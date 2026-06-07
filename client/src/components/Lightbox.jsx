import React, { useState, useEffect, useRef } from 'react';

const Lightbox = ({ photo, photos = [], currentIndex = 0, onClose, onNavigate }) => {
  const [zoom, setZoom] = useState(1);
  const [touchStart, setTouchStart] = useState(0);
  const [slideDir, setSlideDir] = useState(0);
  const containerRef = useRef(null);
  const galleryMode = photos && photos.length > 0 && onNavigate;

  const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.2, 3));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.2, 1));
  const handleReset = () => setZoom(1);

  const handlePrevious = () => {
    if (galleryMode && currentIndex > 0) {
      setSlideDir(1);
      onNavigate(currentIndex - 1);
    }
  };

  const handleNext = () => {
    if (galleryMode && currentIndex < photos.length - 1) {
      setSlideDir(-1);
      onNavigate(currentIndex + 1);
    }
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrevious();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    if (containerRef.current) {
      containerRef.current.addEventListener('keydown', handleKeyDown);
    }
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      if (containerRef.current) {
        containerRef.current.removeEventListener('keydown', handleKeyDown);
      }
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [currentIndex, galleryMode]);

  // Touch/swipe support
  const handleTouchStart = (e) => {
    setTouchStart(e.touches[0].clientX);
  };

  const handleTouchEnd = (e) => {
    if (!galleryMode) return;
    const touchEnd = e.changedTouches[0].clientX;
    const diff = touchStart - touchEnd;

    if (Math.abs(diff) > 50) {
      if (diff > 0) {
        handleNext();
      } else {
        handlePrevious();
      }
    }
  };

  if (!photo) return null;

  return (
    <div className="lightbox-overlay" onClick={onClose} ref={containerRef} tabIndex="0">
      <div className="lightbox-container" onClick={e => e.stopPropagation()}>
        <div
          className="lightbox-image-wrapper"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          style={{ '--slide-dir': slideDir }}
        >
          <img
            src={photo.url || photo.filename}
            alt={photo.title}
            className="lightbox-image"
            style={{ transform: `scale(${zoom})` }}
          />
        </div>

        {/* Navigation arrows for gallery mode */}
        {galleryMode && (
          <>
            <button
              className="lightbox-nav-btn lightbox-nav-prev"
              onClick={handlePrevious}
              disabled={currentIndex === 0}
              title="Previous photo (← key)"
              aria-label="Previous"
            >
              ‹
            </button>
            <button
              className="lightbox-nav-btn lightbox-nav-next"
              onClick={handleNext}
              disabled={currentIndex === photos.length - 1}
              title="Next photo (→ key)"
              aria-label="Next"
            >
              ›
            </button>
            <div className="lightbox-counter">
              {currentIndex + 1} / {photos.length}
            </div>
          </>
        )}

        <div className="lightbox-controls">
          <button onClick={handleZoomOut} className="zoom-btn" title="Zoom Out">−</button>
          <span className="zoom-level">{Math.round(zoom * 100)}%</span>
          <button onClick={handleZoomIn} className="zoom-btn" title="Zoom In">+</button>
          <button onClick={handleReset} className="reset-btn" title="Reset">Reset</button>
          <button onClick={onClose} className="close-btn" title="Close (Esc key)">✕</button>
        </div>

        <div className="lightbox-info">
          <h3>{photo.title}</h3>
          {photo.description && <p>{photo.description}</p>}
        </div>
      </div>
    </div>
  );
};
export default Lightbox;