import React, { useCallback, useState } from 'react';
import { blurredImageUrl, sizedImageUrl } from '../utils/message';

interface ChatImageProps {
  src: string;
  // the photo's pixel size, saved with newer messages; older ones don't have it
  width?: number;
  height?: number;
  onOpen: (url: string) => void;
}

// a failed load is retried this many times (after 1s, 2s, 4s) before giving up
const MAX_RETRIES = 3;
// a photo is never shown wider than this (the bubble may make it narrower)
const MAX_WIDTH_PX = 800;

// add a throwaway query param so the browser doesn't reuse the failed response
const withRetryParam = (src: string, attempt: number) =>
  attempt === 0 ? src : `${src}${src.includes('?') ? '&' : '?'}retry=${attempt}`;

// A photo sent in a chat, loaded the way Telegram does it:
//  - when the message carries the photo's size, a box of exactly that shape is reserved,
//    so nothing below moves when the photo arrives
//  - a tiny blurred copy (~600 bytes) fills the box at once, and the real photo fades in over it
// A few automatic retries cover network hiccups, then a "tap to retry" note.
export const ChatImage: React.FC<ChatImageProps> = ({ src: rawSrc, width, height, onOpen }) => {
  const src = sizedImageUrl(rawSrc, 'chat');
  const blurSrc = blurredImageUrl(rawSrc);
  const hasSize = Boolean(width && height);

  const [status, setStatus] = useState<'loading' | 'loaded' | 'broken'>('loading');
  const [attempt, setAttempt] = useState(0);

  // A different picture starts fresh. Done during render, not in an effect: an effect runs
  // after the browser may already have shown a cached photo, and would hide it again for good.
  const [shownSrc, setShownSrc] = useState(src);
  if (src !== shownSrc) {
    setShownSrc(src);
    setStatus('loading');
    setAttempt(0);
  }

  // a photo already in the browser cache can finish before React sees its load event
  const checkComplete = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth > 0) setStatus('loaded');
  }, []);

  const handleError = () => {
    if (attempt < MAX_RETRIES) {
      const next = attempt + 1;
      setTimeout(() => setAttempt((a) => (a === attempt ? next : a)), 1000 * 2 ** attempt);
    } else {
      setStatus('broken');
    }
  };

  if (status === 'broken') {
    return (
      <button
        type="button"
        onClick={() => {
          setStatus('loading');
          setAttempt((a) => a + 1);
        }}
        className="flex items-center gap-2 rounded-lg bg-black/10 dark:bg-white/10 px-3 py-4 text-sm opacity-80"
      >
        <span aria-hidden="true">🖼️</span> Image unavailable · tap to retry
      </button>
    );
  }

  const loaded = status === 'loaded';

  // with a known size the box has the photo's exact shape from the start
  const frameStyle: React.CSSProperties | undefined = hasSize
    ? { width: `${Math.min(width!, MAX_WIDTH_PX)}px`, maxWidth: '100%', aspectRatio: `${width} / ${height}` }
    : undefined;

  let photoClass: string;
  if (hasSize) {
    photoClass = `absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`;
  } else {
    photoClass = loaded ? 'block max-w-full' : 'absolute inset-0 opacity-0 pointer-events-none';
  }

  return (
    <div className="relative max-w-full sm:max-w-sm py-1 cursor-pointer">
      <div
        className={`relative overflow-hidden rounded-md ${loaded ? '' : 'bg-black/10 dark:bg-white/10'} ${!hasSize && !loaded ? 'min-h-24 min-w-40' : ''}`}
        style={frameStyle}
        onClick={() => onOpen(sizedImageUrl(rawSrc, 'full'))}
      >
        {!loaded && blurSrc && (
          <img
            src={blurSrc}
            alt=""
            aria-hidden="true"
            // without a known size this in-flow copy gives the box the photo's shape;
            // scale hides the soft edges the blur leaves
            className={`scale-110 blur-md ${hasSize ? 'absolute inset-0 w-full h-full object-cover' : 'block w-96 max-w-full h-auto'}`}
          />
        )}
        {!loaded && !blurSrc && !hasSize && <div className="w-56 max-w-full h-40 animate-pulse" />}
        {!loaded && (
          <span role="status" className="sr-only">
            Loading image…
          </span>
        )}
        <img
          key={attempt}
          ref={checkComplete}
          src={withRetryParam(src, attempt)}
          alt="Sent image"
          decoding="async"
          className={photoClass}
          onLoad={() => setStatus('loaded')}
          onError={handleError}
        />
      </div>
    </div>
  );
};
