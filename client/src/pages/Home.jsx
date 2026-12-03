import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../store/authContext.jsx';
import PhotoGrid from '../components/PhotoGrid.jsx';
import Lightbox from '../components/Lightbox.jsx';
import api from '../services/api.js';
const Home = () => {
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);
  const [index, setIndex] = useState(0);
  const [prevHeroPhoto, setPrevHeroPhoto] = useState(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [zoomedPhotoIndex, setZoomedPhotoIndex] = useState(null);
  const [showLightbox, setShowLightbox] = useState(false);
  const { user } = useAuth();
  const heroPhoto = featured[index] || null;
  useEffect(() => {
    const loadFeatured = async () => {
      try {
        const res = await api.get('/photos', { params: { limit: 1000 } });
        const data = res.data;
        setFeatured(data.photos || data || []);
      } catch (err) {
        console.error('Load featured failed', err);
        setFeatured([]);
      } finally {
        setLoading(false);
      }
    };
    loadFeatured();
  }, []);

  useEffect(() => {
    if (!featured || featured.length === 0) return;
    setIndex(0);
    setPrevHeroPhoto(null);
    setIsTransitioning(false);

    let cleanupTimeout = null;
    const rotation = setInterval(() => {
      setIndex((prevIndex) => {
        const nextIndex = featured.length ? (prevIndex + 1) % featured.length : 0;
        setPrevHeroPhoto(featured[prevIndex] || null);
        setIsTransitioning(true);
        if (cleanupTimeout) {
          clearTimeout(cleanupTimeout);
        }
        cleanupTimeout = setTimeout(() => {
          setPrevHeroPhoto(null);
          setIsTransitioning(false);
        }, 1400);
        return nextIndex;
      });
    }, 6000);

    return () => {
      clearInterval(rotation);
      if (cleanupTimeout) clearTimeout(cleanupTimeout);
    };
  }, [featured]);

  const handlePhotoClick = (photo, photoIndex = null) => {
    if (photoIndex !== null) {
      setZoomedPhotoIndex(photoIndex);
    } else {
      const idx = featured.findIndex(f => f.id === photo.id);
      setZoomedPhotoIndex(idx >= 0 ? idx : 0);
    }
    setShowLightbox(true);
  };

  const handleCloseLightbox = () => {
    setShowLightbox(false);
  };

  const handleNavigateLightbox = (newIndex) => {
    setZoomedPhotoIndex(newIndex);
  };

  return (
    <div className="home">
      <section className="hero">
        <div className="hero-banner" onClick={() => heroPhoto && handlePhotoClick(heroPhoto, 0)}>
          <div className="hero-bg-wrapper">
            {prevHeroPhoto && (
              <img
                src={prevHeroPhoto.filename}
                alt={prevHeroPhoto.title || 'Previous Featured'}
                className="hero-bg hero-bg-old"
              />
            )}
            {heroPhoto ? (
              <img
                src={heroPhoto.filename}
                alt={heroPhoto.title || 'Featured'}
                className={`hero-bg hero-bg-current ${isTransitioning ? 'fade-in' : ''}`}
              />
            ) : (
              <div className="hero-bg hero-bg-current" style={{ background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)' }} />
            )}
          </div>
          <div className="hero-overlay" />

          <div className="hero-content">
            <span className="hero-label">ናፍቆት</span>
            <h1>ሙ እና በ</h1>
            <p className="hero-subtitle">የሁልጊዜ ጓደኝነት</p>
          </div>

          <div className="hero-flowers">
            {Array.from({ length: 10 }).map((_, idx) => (
              <span key={idx} className="flower" />
            ))}
          </div>
        </div>
      </section>

      <section className="hero-product">
        <div className="hero-product-card">
          <h2 style={{ textAlign: 'center', marginBottom: '1rem' }}>Featured Photos</h2>
          {loading ? <div style={{ textAlign: 'center' }}>Loading...</div> : (featured.length ? <PhotoGrid photos={featured} onPhotoClick={handlePhotoClick} /> : <div style={{ textAlign: 'center' }}>No featured photos yet.</div>)}
        </div>
      </section>

      <section className="quick-links">
        {user && user.role === 'admin' && <Link to="/upload">upload</Link>}
        <Link to="/profile">profile</Link>
        <Link to="/gallery">gallery</Link>
      </section>

      {showLightbox && zoomedPhotoIndex !== null && featured[zoomedPhotoIndex] && (
        <Lightbox
          photo={featured[zoomedPhotoIndex]}
          photos={featured}
          currentIndex={zoomedPhotoIndex}
          onClose={handleCloseLightbox}
          onNavigate={handleNavigateLightbox}
        />
      )}
    </div>
  );
};

export default Home;
