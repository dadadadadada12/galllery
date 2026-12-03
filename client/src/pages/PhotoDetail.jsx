import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api.js';
import Comments from '../components/Comments.jsx';
import { useAuth } from '../store/authContext.jsx';

const PhotoDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [photo, setPhoto] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/photos/${id}`).then(res => setPhoto(res.data)).catch(() => setPhoto(null));
  }, [id]);

  const handleDelete = async () => {
    if (!window.confirm('Delete this photo? This cannot be undone.')) return;
    setDeleting(true);
    setError('');
    try {
      await api.delete(`/photos/${id}`);
      navigate('/gallery');
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to delete photo.');
    } finally {
      setDeleting(false);
    }
  };

  if (!photo) return <div>Loading...</div>;

  const canDelete = user && (user.role === 'admin' || String(user.id) === String(photo.userId));
  const apiBase = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

  return (
    <div className="photo-detail">
      <img src={photo.filename} alt={photo.title} className="full-photo" />
      <div className="photo-meta">
        <h2>{photo.title}</h2>
        <p className="photo-description">{photo.description}</p>
        {photo.cameraInfo && <p className="photo-camera">Camera: {photo.cameraInfo.make} {photo.cameraInfo.model}</p>}
        <p className="photo-stats">Views: {photo.views} | Downloads: {photo.downloads}</p>
        <div className="photo-actions">
          <a
            href={`${apiBase}/photos/download/${photo.id}?resolution=original`}
            download
            className="beauty-button"
          >
            Download Original
          </a>
          <select
            className="download-select"
            onChange={(e) => {
              const resolution = e.target.value;
              if (!resolution) return;
              window.open(`${apiBase}/photos/download/${photo.id}?resolution=${resolution}`);
            }}
          >
            <option value="">Choose resolution</option>
            <option value="small">Small (200px)</option>
            <option value="medium">Medium (800px)</option>
            <option value="large">Large (1600px)</option>
            <option value="original">Original</option>
          </select>
        </div>
        {canDelete && (
          <button className="danger-button" onClick={handleDelete} disabled={deleting}>
            {deleting ? 'Deleting...' : 'Delete Photo'}
          </button>
        )}
        {error && <p className="form-error">{error}</p>}
      </div>
      <Comments photoId={photo.id} />
    </div>
  );
};
export default PhotoDetail;