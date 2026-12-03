import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import api from '../services/api.js';
import { useAuth } from '../store/authContext.jsx';

const Login = () => {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const errorParam = params.get('error');
    if (errorParam === 'google_not_registered') {
      setError('Google account not registered. Please sign up with Google first.');
    } else if (errorParam === 'google_auth_failed') {
      setError('Google authentication was cancelled or failed. Please try again.');
    } else if (errorParam) {
      setError('Authentication failed. Please try again.');
    }
    if (user) navigate('/');
  }, [user, navigate, location.search]);

  useEffect(() => {
    if (!photoFile) {
      setPhotoPreview(null);
      return;
    }

    const objectUrl = URL.createObjectURL(photoFile);
    setPhotoPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [photoFile]);

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0] || null;
    setPhotoFile(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await api.post('/login', { email, password });
      login(res.data.token, res.data.user);
      navigate('/');
    } catch (err) {
      console.error('Login error:', err);
      const message = err.response?.data?.error || err.message || 'Login failed. Please try again.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-split-page">
      <div className="auth-image-half">
        <div className="auth-image-frame">
          {photoPreview ? (
            <img src={photoPreview} alt="Gallery preview" />
          ) : (
            <div className="auth-image-placeholder">
              <span>Your Gallery Preview</span>
            </div>
          )}
        </div>
        <label className="photo-upload-button">
          <span>+ Choose Image</span>
          <input type="file" accept="image/*" onChange={handlePhotoChange} />
        </label>
      </div>

      <div className="auth-form-half">
        <div className="auth-form-container">
          <h1>Login</h1>
          <form onSubmit={handleSubmit} className="auth-form">
            <label>
              Email
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
            <label>
              Password
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </label>
            {error && <p className="form-error">{error}</p>}
            <button type="submit" disabled={loading}>
              {loading ? 'Logging in…' : 'Login'}
            </button>
          </form>
          <div style={{ marginTop: 12 }}>
            <button type="button" onClick={() => {
              const oauthUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api') + '/auth/google?mode=login';
              window.location.href = oauthUrl;
            }} className="google-btn">Login with Google</button>
          </div>
          <p className="auth-link">Don't have an account? <Link to="/register">Register here</Link></p>
        </div>
      </div>
    </div>
  );
};

export default Login;