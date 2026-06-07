
import React from 'react';
import Masonry from 'react-masonry-css';

const PhotoGrid = ({ photos, onPhotoClick }) => {
  const breakpointColumns = { default: 4, 1100: 3, 700: 2, 500: 1 };
  return (
    <Masonry breakpointCols={breakpointColumns} className="masonry-grid">
      {photos.map(photo => (
        <div key={photo.id} className="photo-item" onClick={() => onPhotoClick(photo)}>
          <img src={photo.filename} alt={photo.title} loading="lazy" />
          <div className="overlay">
            <span>{photo.title}</span>
          </div>
        </div>
      ))}
    </Masonry>
  );
};
export default PhotoGrid;