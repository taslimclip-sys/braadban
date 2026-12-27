import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { NewsEngine, POLL_INTERVAL_SEC } from './server/newsEngine.ts';
import type { GroundedSource, NewsItem } from './src/types/news.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isProduction = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT) || 3000;

const app = express();
app.use(express.json({ limit: '100kb' }));

// Track SSE clients
const sseClients = new Set<express.Response>();

function broadcastSse(event: string, data: unknown): void {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(payload);
    } catch {
      sseClients.delete(res);
    }
  }
}

const newsEngine = new NewsEngine((newItems: NewsItem[]) => {
  broadcastSse('breaking', {
    items: newItems,
    lastSyncAt: new Date().toISOString(),
  });
});

// Shared server-side Gemini client
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function extractGroundedSources(interaction: {
  steps?: Array<{
    type?: string;
    content?: Array<{
      type?: string;
      annotations?: Array<{ type?: string; url?: string; title?: string }>;
    }>;
  }>;
}): GroundedSource[] {
  const seen = new Set<string>();
  const sources: GroundedSource[] = [];
  for (const step of interaction.steps ?? []) {
    if (step.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block.type === 'text') {
          for (const ann of block.annotations ?? []) {
            if (ann.type === 'url_citation' && ann.url && !seen.has(ann.url)) {
              try {
                const parsed = new URL(ann.url);
                if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
                  seen.add(ann.url);
                  sources.push({
                    url: parsed.toString(),
                    title: ann.title?.trim() || parsed.hostname.replace(/^www\./, ''),
                  });
                }
              } catch {
                // Skip invalid citation URLs
              }
            }
          }
        }
      }
    }
  }
  return sources.slice(0, 8);
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, connectedClients: sseClients.size });
});

// Latest live wire news
app.get('/api/news', async (req, res) => {
  try {
    const category = typeof req.query.category === 'string' ? req.query.category : 'all';
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const refresh = req.query.refresh === 'true';

    await newsEngine.syncAll(refresh);
    const snapshot = newsEngine.getSnapshot(category, q);
    res.json(snapshot);
  } catch (err) {
    console.error('Error fetching news snapshot:', err);
    res.status(502).json({ error: 'Unable to sync live news feeds right now.' });
  }
});

// Safe custom topic live feed
app.get('/api/news/topic', async (req, res) => {
  try {
    const topic = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const lang = req.query.lang === 'en' ? 'en' : 'bn';
    if (!topic || topic.length < 2) {
      res.status(400).json({ error: 'Please provide a topic keyword (at least 2 characters).' });
      return;
    }
    const items = await newsEngine.fetchCustomTopic(topic, lang);
    res.json({ topic, items, syncedAt: new Date().toISOString() });
  } catch (err) {
    console.error('Error fetching custom topic:', err);
    res.status(502).json({ error: 'Unable to fetch live topic feed.' });
  }
});

// Real-time Server-Sent Events stream
app.get('/api/stream', async (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  sseClients.add(res);

  // Send immediate snapshot on connection
  try {
    const snapshot = newsEngine.getSnapshot();
    if (snapshot.items.length === 0) {
      await newsEngine.syncAll(false);
    }
    res.write(`event: snapshot\ndata: ${JSON.stringify(newsEngine.getSnapshot())}\n\n`);
  } catch {
    res.write(`event: error\ndata: ${JSON.stringify({ message: 'Initial sync pending' })}\n\n`);
  }

  const heartbeat = setInterval(() => {
    try {
      res.write(`event: heartbeat\ndata: ${JSON.stringify({ ts: Date.now() })}\n\n`);
    } catch {
      clearInterval(heartbeat);
      sseClients.delete(res);
    }
  }, 25_000);

  req.on('close', () => {
    clearInterval(heartbeat);
    sseClients.delete(res);
  });
});

// Grounded live breaking search via server-side Gemini Interactions API
app.post('/api/live-pulse', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Live briefing service is not configured yet. Add GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  const rawQuery = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
  const lang = req.body?.lang === 'en' ? 'en' : 'bn';
  if (!rawQuery || rawQuery.length < 2 || rawQuery.length > 180) {
    res.status(400).json({ error: 'Please enter a valid news topic or question (2-180 characters).' });
    return;
  }

  try {
    const langInstruction =
      lang === 'bn'
        ? 'Write the response clearly in natural Bengali (বাংলা). Keep it crisp, factual, and journalistic.'
        : 'Write the response clearly in crisp, factual English with a neutral newsroom tone.';

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: `${langInstruction} You are a real-time breaking news desk wire. Summarize the absolute latest verified developments on the requested topic in 3 to 5 short bullet points separated by newlines. Mention timing when verified. Do not fabricate facts.`,
      input: `Latest breaking news right now about: ${rawQuery}`,
      tools: [{ type: 'google_search' }],
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const text = interaction.output_text?.trim() || '';
    if (!text) {
      res.status(502).json({ error: 'No grounded update returned for this topic.' });
      return;
    }

    const sources = extractGroundedSources(interaction);
    res.json({
      text,
      sources,
      query: rawQuery,
      generatedAt: new Date().toISOString(),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to fetch live briefing.';
    console.error('Gemini live-pulse error:', message);
    res.status(502).json({ error: `Live briefing failed: ${message}` });
  }
});

// Grounded instant story brief
app.post('/api/brief', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Instant briefing service is not configured yet. Add GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 260) : '';
  const source = typeof req.body?.source === 'string' ? req.body.source.trim().slice(0, 80) : '';
  const summary = typeof req.body?.summary === 'string' ? req.body.summary.trim().slice(0, 500) : '';
  const lang = req.body?.lang === 'en' ? 'en' : 'bn';

  if (!title) {
    res.status(400).json({ error: 'Article headline is required.' });
    return;
  }

  try {
    const langInstruction =
      lang === 'bn'
        ? 'Write the briefing in clear, natural Bengali (বাংলা) suitable for a fast-moving reader.'
        : 'Write the briefing in crisp, direct English suitable for a fast-moving reader.';

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: `${langInstruction} Give a concise breaking-news brief with: 1 short lead sentence (what happened), followed by 3 concise key points or context lines (why it matters / what to watch next). No filler, no hype.`,
      input: `Headline: ${title}\nSource: ${source || 'News wire'}\nSnippet: ${summary || 'N/A'}\n\nVerify the latest context and give a fast news brief.`,
      tools: [{ type: 'google_search' }],
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const text = interaction.output_text?.trim() || '';
    if (!text) {
      res.status(502).json({ error: 'Could not generate a brief for this story.' });
      return;
    }

    const sources = extractGroundedSources(interaction);
    res.json({
      text,
      sources,
      query: title,
      generatedAt: new Date().toISOString(),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to generate story brief.';
    console.error('Gemini brief error:', message);
    res.status(502).json({ error: `Briefing failed: ${message}` });
  }
});

// Mount Vite in dev, static dist in production
async function startServer(): Promise<void> {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const localDist = path.resolve(__dirname, 'dist');
    const distDir = fs.existsSync(localDist) ? localDist : path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (req, res) => {
        if (req.path.startsWith('/api/')) {
          res.status(404).json({ error: 'Not found' });
          return;
        }
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Prothom Khobor server running on http://0.0.0.0:${PORT}`);
    // Prime feed immediately in background
    newsEngine.syncAll(true).catch((err) => {
      console.error('Initial news sync warning:', err);
    });
    // Poll every POLL_INTERVAL_SEC seconds for fresh breaking stories
    setInterval(() => {
      newsEngine
        .syncAll(true)
        .then((snapshot) => {
          broadcastSse('sync', {
            lastSyncAt: snapshot.lastSyncAt,
            sources: snapshot.sources,
            totalItems: snapshot.items.length,
          });
        })
        .catch((err) => {
          console.error('Background poll error:', err);
        });
    }, POLL_INTERVAL_SEC * 1000);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
