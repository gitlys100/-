import { useState } from 'react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackLabel,
}: ResilientImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#EDF2EE] via-[#E5ECE7] to-[#DCE5DF] text-[#1E4D3B] ${className}`}
      >
        <svg
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.25"
          aria-hidden="true"
          className="opacity-65"
        >
          <path d="M12 21c0-6 4-11 9-13-1 6-4 11-9 13Z" />
          <path d="M12 21c0-6-4-11-9-13 1 6 4 11 9 13Z" />
          <path d="M12 21V9" />
        </svg>
        {fallbackLabel && (
          <span className="mt-1.5 font-serif text-xs text-[#3C4D43]">{fallbackLabel}</span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
