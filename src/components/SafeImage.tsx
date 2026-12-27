import { useState } from 'react';
import { Newspaper } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  fallbackSrc?: string;
  alt: string;
  className?: string;
  containerClassName?: string;
}

export function SafeImage({
  src,
  fallbackSrc,
  alt,
  className = 'w-full h-full object-cover',
  containerClassName = 'relative overflow-hidden bg-[#ECE7DE] dark:bg-[#1E1B18]',
}: SafeImageProps) {
  const [stage, setStage] = useState<'primary' | 'fallback' | 'empty'>(
    src ? 'primary' : fallbackSrc ? 'fallback' : 'empty',
  );

  const activeSrc = stage === 'primary' ? src : stage === 'fallback' ? fallbackSrc : undefined;

  return (
    <div className={containerClassName}>
      {activeSrc ? (
        <img
          src={activeSrc}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => {
            if (stage === 'primary' && fallbackSrc) {
              setStage('fallback');
            } else {
              setStage('empty');
            }
          }}
          className={className}
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-4 text-[#8C8378] dark:text-[#6E675E] bg-gradient-to-br from-[#F2EDE4] to-[#E5DED2] dark:from-[#1D1A17] dark:to-[#151311]">
          <Newspaper className="w-7 h-7 opacity-60" strokeWidth={1.3} />
        </div>
      )}
    </div>
  );
}
