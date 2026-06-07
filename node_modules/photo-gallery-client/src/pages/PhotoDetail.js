
import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import Comments from '../components/Comments';
import ShareButtons from '../components/ShareButtons';

const PhotoDetail = () => {
  const { id } = useParams();
  const [photo, setPhoto] = useState(null);
  useEffect(() => { api.get(`/photos/${id}`).then(res => setPhoto(res.data)); }, [id]);
  if (!photo) return <div>Loading...</div>;

  return (
    <div className="photo-detail">
      <img src={photo.filename} alt={photo.title} className="full-photo" />
      <div className="photo-meta">
        <h2>{photo.title}</h2>
        <p>{photo.description}</p>
        <p>Taken on: {new Date(photo.createdAt).toLocaleDateString()}</p>
        <p>Tags: {photo.tags?.join(', ')}</p>
        {photo.cameraInfo && <p>Camera: {photo.cameraInfo.make} {photo.cameraInfo.model}</p>}
        <p>Views: {photo.views} | Downloads: {photo.downloads}</p>
        <a href={`/api/photos/download/${photo.id}?resolution=original`} download>Download Original</a>
        <select onChange={(e) => window.open(`/api/photos/download/${photo.id}?resolution=${e.target.value}`)}>
          <option value="">Choose resolution</option>
          <option value="small">Small (200px)</option>
          <option value="medium">Medium (800px)</option>
          <option value="large">Large (1600px)</option>
          <option value="original">Original</option>
        </select>
        <ShareButtons photo={photo} />
      </div>
      <Comments photoId={photo.id} />
    </div>
  );
};
export default PhotoDetail;