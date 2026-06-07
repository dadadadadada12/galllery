
import React, { useState, useEffect, useCallback, useRef } from 'react';
import PhotoGrid from '../components/PhotoGrid';
import Filters from '../components/Filters';
import Lightbox from '../components/Lightbox';// not ligybox-react, custom component for better control
import api from '../services/api';

const Gallery = () => {
  const [photos, setPhotos] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [filters, setFilters] = useState({ tag: '', album: '', search: '' });
  const [lightboxPhoto, setLightboxPhoto] = useState(null);
  const loader = useRef(null);

  const fetchPhotos = useCallback(async () => {
    const res = await api.get('/photos', { params: { page, limit: 20, ...filters } });
    setPhotos(prev => page === 1 ? res.data.photos : [...prev, ...res.data.photos]);
    setHasMore(page < res.data.pages);
  }, [page, filters]);

  useEffect(() => { fetchPhotos(); }, [fetchPhotos]);

  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore) setPage(p => p+1);
    }, { threshold: 1 });
    if (loader.current) observer.observe(loader.current);
    return () => observer.disconnect();
  }, [hasMore]);

  const handleFilterChange = (newFilters) => {
    setFilters(newFilters);
    setPage(1);
    setPhotos([]);
  };

  return (
    <div className="gallery-page">
      <Filters onFilter={handleFilterChange} />
      <PhotoGrid photos={photos} onPhotoClick={setLightboxPhoto} />
      <div ref={loader} style={{ height: '20px' }}></div>
      {lightboxPhoto && <Lightbox photo={lightboxPhoto} onClose={() => setLightboxPhoto(null)} />}
    </div>
  );
};
export default Gallery;