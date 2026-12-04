import { useEffect, useMemo, useState } from 'react';
import './Card.css';

function Card({ title, description, image, images, type = 'service' }) {
  const isService = type === 'service';
  const photoList = useMemo(() => {
    if (Array.isArray(images) && images.length > 0) {
      return images.filter(Boolean);
    }
    return image ? [image] : [];
  }, [image, images]);

  const [activeIdx, setActiveIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const hasMultiple = photoList.length > 1;

  useEffect(() => {
    if (!hasMultiple || isPaused) return undefined;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % photoList.length);
    }, 3600);

    return () => window.clearInterval(timer);
  }, [hasMultiple, isPaused, photoList.length]);

  const safeIdx = photoList.length > 0 ? activeIdx % photoList.length : 0;

  return (
    <div
      className={`card ${type}-card`}
      onMouseEnter={() => hasMultiple && setIsPaused(true)}
      onMouseLeave={() => hasMultiple && setIsPaused(false)}
    >
      <div className="card-link-wrapper" style={{ cursor: 'default' }}>
        <div
          className="card-image"
          onClick={() => hasMultiple && setActiveIdx((prev) => (prev + 1) % photoList.length)}
          style={hasMultiple ? { cursor: 'pointer' } : undefined}
        >
          {photoList.map((src, idx) => (
            <img
              key={`${src}-${idx}`}
              src={src}
              alt={title || 'Gallery item'}
              className={`card-slide-img ${idx === safeIdx ? 'active' : ''}`}
              loading={idx === 0 ? 'eager' : 'lazy'}
            />
          ))}

          {hasMultiple && (
            <div className="card-dots" role="tablist" aria-label={`${title || 'Service'} photos`}>
              {photoList.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={idx === safeIdx}
                  aria-label={`View photo ${idx + 1}`}
                  className={`card-dot ${idx === safeIdx ? 'active' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveIdx(idx);
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {isService && (title || description) && (
          <div className="card-content">
            {title && <h3 className="card-title">{title}</h3>}
            {description && <p className="card-description">{description}</p>}
          </div>
        )}
      </div>
    </div>
  );
}

export default Card;
