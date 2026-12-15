import React, { useState } from 'react';
import { Newspaper } from 'lucide-react';

interface EditorialImageProps {
  src?: string;
  alt: string;
  className?: string;
  aspectClass?: string;
  fallbackTitle?: string;
}

export const EditorialImage: React.FC<EditorialImageProps> = ({
  src,
  alt,
  className = '',
  aspectClass = 'aspect-video',
  fallbackTitle = 'AM PM NEWS MEDIA',
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`relative overflow-hidden bg-stone-100 dark:bg-slate-800 flex flex-col items-center justify-center p-6 text-center border border-stone-200 dark:border-slate-700 ${aspectClass} ${className}`}
        role="img"
        aria-label={alt}
      >
        <Newspaper className="w-8 h-8 text-red-800 dark:text-red-400 mb-2 opacity-80" aria-hidden="true" />
        <span className="text-xs font-semibold tracking-wide text-stone-600 dark:text-stone-300 line-clamp-2 max-w-xs">
          {fallbackTitle}
        </span>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-stone-200 dark:bg-slate-800 ${aspectClass} ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
      />
    </div>
  );
};
