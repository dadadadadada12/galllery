import React, { useState } from 'react';

const PhotoGrid = ({ photos, onPhotoClick }) => {
  const [imageErrors, setImageErrors] = useState({});

  const handleImageError = (photoId) => {
    setImageErrors(prev => ({ ...prev, [photoId]: true }));
  };

  return (
    <div className="photo-grid">
      {photos.map(photo => (
        <div key={photo.id} className="photo-item" onClick={() => onPhotoClick(photo)}>
          {!imageErrors[photo.id] ? (
            <img
              src={photo.filename || photo.url}
              alt={photo.title || 'Photo'}
              loading="lazy"
              onError={() => handleImageError(photo.id)}
              className="photo-image"
            />
          ) : (
            <div className="photo-error-placeholder">
              <span>📷</span>
              <p>Image not available</p>
            </div>
          )}
          <div className="photo-overlay">
            <div className="photo-info">
              <h3 className="photo-title">{photo.title || 'Untitled'}</h3>
              {photo.description && <p className="photo-description">{photo.description}</p>}
              <span className="photo-stats">👁️ {photo.views || 0} views</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
export default PhotoGrid;