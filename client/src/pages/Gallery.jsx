import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import PhotoGrid from '../components/PhotoGrid.jsx';
import SearchBar from '../components/SearchBar.jsx';
import Lightbox from '../components/Lightbox.jsx';
import api from '../services/api.js';

const Gallery = () => {
  const [searchParams] = useSearchParams();
  const [photos, setPhotos] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    tag: searchParams.get('tag') || '',
    album: searchParams.get('album') || '',
    search: searchParams.get('search') || '',
  });
  const [lightboxPhoto, setLightboxPhoto] = useState(null);
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const loader = useRef(null);

  const handlePhotoClick = (photo) => {
    const index = photos.findIndex(p => p.id === photo.id);
    setLightboxPhoto(photo);
    setLightboxIndex(index);
  };

  const fetchPhotos = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/photos', { params: { page, limit: 20, ...filters } });
      setPhotos(prev => page === 1 ? (res.data.photos || []) : [...prev, ...(res.data.photos || [])]);
      setHasMore(page < (res.data.pages || 0));
    } catch (err) {
      console.error('Error fetching photos:', err);
    } finally {
      setLoading(false);
    }
  }, [page, filters]);

  useEffect(() => { fetchPhotos(); }, [fetchPhotos]);

  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore && !loading) setPage(p => p + 1);
    }, { threshold: 0.5 });
    if (loader.current) observer.observe(loader.current);
    return () => observer.disconnect();
  }, [hasMore, loading]);

  const handleSearch = (query) => {
    setFilters(prev => ({ ...prev, search: query }));
    setPage(1);
    setPhotos([]);
  };

  return (
    <div className="gallery-page">
      <div className="gallery-header">
        <h1>Photo Gallery</h1>
        <p className="gallery-subtitle">Explore {photos.length} stunning photos</p>
        <SearchBar onSearch={handleSearch} variant="gallery" placeholder="Search photos by title or tag..." />
      </div>
      <PhotoGrid photos={photos} onPhotoClick={handlePhotoClick} />
      {photos.length === 0 && !loading && (
        <div className="empty-state">
          <p>No photos found. Try adjusting your search.</p>
        </div>
      )}
      <div ref={loader} style={{ height: '40px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        {loading && <span className="loader"></span>}
      </div>
      {lightboxPhoto && (
        <Lightbox
          photo={lightboxPhoto}
          photos={photos}
          currentIndex={lightboxIndex}
          onClose={() => {
            setLightboxPhoto(null);
            setLightboxIndex(null);
          }}
          onNavigate={(newIndex) => {
            if (newIndex >= 0 && newIndex < photos.length) {
              setLightboxIndex(newIndex);
              setLightboxPhoto(photos[newIndex]);
            }
          }}
        />
      )}
    </div>
  );
};
export default Gallery;