import { useState } from 'react';
import { Warehouse } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function SafeImage({ src, alt, className = '', fallbackLabel }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EEF2EC] text-[#4F5D54] select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <Warehouse className="w-8 h-8 text-[#1B4332]/50 mb-2" />
        <span className="text-xs font-medium text-[#4F5D54] px-4 text-center line-clamp-2">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
