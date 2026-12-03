import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import api from '../services/api.js';
import { useAuth } from '../store/authContext.jsx';

const Register = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const errorParam = params.get('error');
    if (errorParam === 'google_auth_failed') {
      setError('Google sign up was cancelled or failed. Please try again.');
    } else if (errorParam) {
      setError('Registration failed. Please try again.');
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
      await api.post('/register', { username, email, password });
      navigate(`/verify-email?email=${encodeURIComponent(email)}`);
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.message || 'Registration failed. Please try again.');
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
          <h1>Create Account</h1>
          <form onSubmit={handleSubmit} className="auth-form">
            <label>
              Username
              <input value={username} onChange={(e) => setUsername(e.target.value)} required />
            </label>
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
              {loading ? 'Creating account…' : 'Register'}
            </button>
            <div style={{ marginTop: 12 }}>
              <button type="button" onClick={() => {
                const oauthUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api') + '/auth/google?mode=register';
                window.location.href = oauthUrl;
              }} className="google-btn">Sign up with Google</button>
            </div>
          </form>
          <p className="auth-link">Already have an account? <Link to="/login">Login here</Link></p>
        </div>
      </div>
    </div>
  );
};

export default Register;
