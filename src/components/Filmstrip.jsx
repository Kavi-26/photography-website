import { useState, useEffect, useRef, useCallback } from 'react';

const pad = (n) => String(n).padStart(2, '0');

export default function Filmstrip({ images = [], fit = 'cover' }) {
  const [index, setIndex] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const thumbsRef = useRef(null);
  const hasInteracted = useRef(false);

  const go = useCallback(
    (dir) => {
      hasInteracted.current = true;
      setIndex((i) => (i + dir + images.length) % images.length);
    },
    [images.length],
  );

  const selectIndex = useCallback((i) => {
    hasInteracted.current = true;
    setIndex(i);
  }, []);

  // Preload and pre-decode adjacent images so arrow-key / click switching is instantaneous
  useEffect(() => {
    if (!images.length) return;
    const preload = (url) => {
      if (!url) return;
      const img = new Image();
      img.src = url;
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {});
      }
    };

    for (let offset = -2; offset <= 3; offset += 1) {
      if (offset === 0) continue;
      const targetIdx = (index + offset + images.length) % images.length;
      preload(images[targetIdx]);
    }
  }, [index, images]);

  // Keep active thumbnail centered horizontally without scrolling the page vertically
  useEffect(() => {
    if (!hasInteracted.current) return;
    const container = thumbsRef.current;
    const activeThumb = container?.children[index];
    if (container && activeThumb) {
      const targetLeft = activeThumb.offsetLeft - container.clientWidth / 2 + activeThumb.clientWidth / 2;
      container.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
    }
  }, [index]);

  // Keyboard navigation for arrow keys, Home/End, and Escape
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Don't intercept if user is typing in form controls
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) || document.activeElement?.isContentEditable) {
        return;
      }

      if (e.key === 'Escape') {
        if (isOpen) {
          e.preventDefault();
          setIsOpen(false);
        }
        return;
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        go(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        go(1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        selectIndex(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        selectIndex(images.length - 1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [images.length, isOpen, go, selectIndex]);

  if (!images.length) return null;

  return (
    <section
      className={`film ${fit}`}
      aria-roledescription="carousel"
      aria-label="Photo gallery filmstrip — use left and right arrow keys to navigate"
    >
      <button
        type="button"
        className="film-stage"
        onClick={() => setIsOpen(true)}
        aria-label="View photo fullscreen in lightbox"
      >
        <img
          src={images[index]}
          alt={`Photo ${index + 1} of ${images.length}`}
          fetchPriority="high"
          decoding="async"
        />
      </button>

      <div className="film-thumbs" ref={thumbsRef}>
        {images.map((src, i) => (
          <button
            key={src}
            type="button"
            className={i === index ? 'on' : ''}
            onClick={() => selectIndex(i)}
            aria-label={`Photo ${i + 1}`}
          >
            <img src={src} alt={`Thumbnail ${i + 1}`} loading="lazy" decoding="async" />
          </button>
        ))}
      </div>

      <div className="story-nav">
        <button
          type="button"
          onClick={() => go(-1)}
          aria-label="Previous photo"
          title="Previous photo (←)"
        >
          ←
        </button>
        <span>{pad(index + 1)} / {pad(images.length)}</span>
        <button
          type="button"
          onClick={() => go(1)}
          aria-label="Next photo"
          title="Next photo (→)"
        >
          →
        </button>
      </div>

      {isOpen && (
        <div className="lightbox-overlay kk-lb-in" onClick={() => setIsOpen(false)}>
          <button
            className="lightbox-close"
            type="button"
            aria-label="Close"
            onClick={() => setIsOpen(false)}
          >
            ✕
          </button>
          <button
            className="lightbox-nav lightbox-prev"
            type="button"
            aria-label="Previous photo"
            title="Previous (←)"
            onClick={(e) => {
              e.stopPropagation();
              go(-1);
            }}
          >
            ←
          </button>
          <img
            key={index}
            className="lightbox-content kk-lb-img"
            src={images[index]}
            alt={`Photo ${index + 1} fullscreen`}
            fetchPriority="high"
            decoding="async"
            onClick={(e) => e.stopPropagation()}
          />
          <button
            className="lightbox-nav lightbox-next"
            type="button"
            aria-label="Next photo"
            title="Next (→)"
            onClick={(e) => {
              e.stopPropagation();
              go(1);
            }}
          >
            →
          </button>
          <div className="lightbox-counter" onClick={(e) => e.stopPropagation()}>
            {pad(index + 1)} / {pad(images.length)}
          </div>
        </div>
      )}
    </section>
  );
}
