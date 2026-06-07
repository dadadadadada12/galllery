import React, { useEffect, useState, useRef } from 'react';
import api from '../services/api.js';

const AdminDashboard = () => {
  const [stats, setStats] = useState({});
  const [pendingPhotos, setPendingPhotos] = useState([]);
  const [analytics, setAnalytics] = useState([]);
  const [heroPhotos, setHeroPhotos] = useState([]);
  const [currentHero, setCurrentHero] = useState(0);
  const [query, setQuery] = useState('');
  const heroTimer = useRef(null);

  useEffect(() => {
    api.get('/admin/stats').then(res => setStats(res.data));
    api.get('/admin/pending-photos').then(res => setPendingPhotos(res.data));
    api.get('/admin/analytics').then(res => setAnalytics(res.data));
    // fetch a small set of public photos to use as hero slides
    api.get('/photos?limit=6').then(res => setHeroPhotos(res.data.photos || []));

    return () => {
      if (heroTimer.current) clearInterval(heroTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!heroPhotos || heroPhotos.length === 0) return;
    heroTimer.current = setInterval(() => {
      setCurrentHero(prev => (prev + 1) % heroPhotos.length);
    }, 4500);
    return () => clearInterval(heroTimer.current);
  }, [heroPhotos]);

  const approve = async (id) => {
    try {
      await api.put(`/admin/approve/${id}`);
      setPendingPhotos(prev => prev.filter(p => p.id !== id));
      setStats(prev => ({ ...prev, pendingPhotos: Math.max((prev.pendingPhotos || 1) - 1, 0) }));
    } catch (err) {
      console.error(err);
    }
  };

  const reject = async (id) => {
    try {
      await api.put(`/admin/reject/${id}`);
      setPendingPhotos(prev => prev.filter(p => p.id !== id));
      setStats(prev => ({ ...prev, pendingPhotos: Math.max((prev.pendingPhotos || 1) - 1, 0) }));
    } catch (err) {
      console.error(err);
    }
  };

  const doSearch = () => {
    const q = (query || '').trim();
    if (!q) return;
    // navigate to gallery with search query
    window.location.href = `${window.location.origin}/gallery?search=${encodeURIComponent(q)}`;
  };

  return (
    <div className="admin-dashboard">
      {/* Hero / Slideshow */}
      <section className="admin-hero">
        <div
          className="slideshow"
          style={{ backgroundImage: `url(${heroPhotos[currentHero]?.filename || ''})` }}
        >
          <div className="hero-content">
            <h1>Admin Dashboard</h1>
            <p style={{ opacity: 0.9 }}>Overview & moderation tools</p>
          </div>
          <div className="hero-search">
            <input
              aria-label="Search photos"
              placeholder="Search photos, tags, or titles..."
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
            <button className="btn" onClick={doSearch}>Search</button>
          </div>
        </div>
      </section>

      <div className="dashboard-content" style={{ padding: '2rem', maxWidth: 1200, margin: '0 auto' }}>
        <div className="stats-cards" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
          <div className="stat-card">Users: {stats.totalUsers || 0}</div>
          <div className="stat-card">Photos: {stats.totalPhotos || 0}</div>
          <div className="stat-card">Pending: {stats.pendingPhotos || 0}</div>
          <div className="stat-card">Views: {stats.totalViews || 0}</div>
          <div className="stat-card">Downloads: {stats.totalDownloads || 0}</div>
          <div className="stat-card">Storage: {stats.storageUsed ? (stats.storageUsed / (1024 * 1024)).toFixed(2) : 0} MB</div>
        </div>

        <h3>Pending Approvals</h3>
        <div className="pending-photos" style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
          {pendingPhotos.length === 0 ? (
            <div>No pending photos.</div>
          ) : (
            pendingPhotos.map(p => (
              <div key={p.id} style={{ background: '#0f172a', padding: '0.6rem', borderRadius: 10, border: '1px solid #283044' }}>
                <img src={p.filename} alt={p.title} style={{ width: '100%', height: 140, objectFit: 'cover', borderRadius: 6 }} />
                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                  <button className="btn" onClick={() => approve(p.id)}>Approve</button>
                  <button style={{ background: '#ef4444', color: 'white' }} onClick={() => reject(p.id)}>Reject</button>
                </div>
              </div>
            ))
          )}
        </div>

        <h3 style={{ marginTop: '1.75rem' }}>Views Over Time</h3>
        <ul>{analytics.map((a,i) => <li key={i}>{a.date}: {a.count}</li>)}</ul>
      </div>
    </div>
  );
};
export default AdminDashboard;