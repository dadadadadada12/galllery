
import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import api from '../services/api';
import { useNavigate } from 'react-router-dom';

const Upload = () => {
  const [files, setFiles] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [albumId, setAlbumId] = useState('');
  const [privacy, setPrivacy] = useState('public');
  const [previewTags, setPreviewTags] = useState({});
  const [uploadError, setUploadError] = useState('');
  const [uploading, setUploading] = useState(false);
  const navigate = useNavigate();

  const onDrop = useCallback(acceptedFiles => {
    setFiles(prev => [...prev, ...acceptedFiles.map(file => Object.assign(file, { preview: URL.createObjectURL(file) }))]);
    // Mock AI preview
    acceptedFiles.forEach(file => {
      // Simulate tag generation
      setPreviewTags(prev => ({ ...prev, [file.name]: ['auto: nature', 'auto: outdoor'] }));
    });
  }, []);
  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, accept: 'image/*' });

  const handleUpload = async () => {
    if (files.length === 0) return;
    setUploading(true);
    setUploadError('');

    try {
      const formData = new FormData();
      files.forEach(file => formData.append('photos', file));
      formData.append('title', title);
      formData.append('description', description);
      formData.append('albumId', albumId);
      formData.append('privacy', privacy);
      await api.post('/photos/upload', formData);
      navigate('/gallery');
    } catch (err) {
      console.error('Upload failed:', err);
      setUploadError(err.response?.data?.error || err.message || 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="upload-page">
      <h2>Upload Photos</h2>
      <div {...getRootProps()} className={`dropzone ${isDragActive ? 'active' : ''}`}>
        <input {...getInputProps()} />
        <p>Drag & drop photos here, or click to select files</p>
      </div>
      <div className="preview-grid">
        {files.map((file, idx) => (
          <div key={idx} className="preview-item">
            <img src={file.preview} alt={file.name} />
            <p>{file.name}</p>
            {previewTags[file.name] && <small>{previewTags[file.name].join(', ')}</small>}
          </div>
        ))}
      </div>
      <div className="form-group">
        <input placeholder="Title (optional)" value={title} onChange={e=>setTitle(e.target.value)} />
        <textarea placeholder="Description" value={description} onChange={e=>setDescription(e.target.value)} />
        <select value={albumId} onChange={e=>setAlbumId(e.target.value)}>
          <option value="">No Album</option>
          {/* Fetch user albums */}
        </select>
        <select value={privacy} onChange={e=>setPrivacy(e.target.value)}>
          <option value="public">Public</option>
          <option value="private">Private</option>
        </select>
        <button onClick={handleUpload} disabled={files.length === 0 || uploading}>
          {uploading ? 'Uploading…' : `Upload ${files.length} photos`}
        </button>
        {uploadError && <p className="form-error" style={{ marginTop: '1rem' }}>{uploadError}</p>}
      </div>
    </div>
  );
};
export default Upload;