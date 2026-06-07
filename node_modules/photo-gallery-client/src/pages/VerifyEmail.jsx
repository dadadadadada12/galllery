import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api.js';
import { useAuth } from '../store/authContext.jsx';

const VerifyEmail = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('Enter the verification code sent to your email.');
  const [loading, setLoading] = useState(false);
  const [resendMessage, setResendMessage] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const emailParam = params.get('email');
    if (emailParam) setEmail(emailParam);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResendMessage('');

    try {
      const res = await api.post('/verify-email', { email, code });
      login(res.data.token, res.data.user);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Verification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email) {
      setError('Please enter your email to resend the code.');
      return;
    }

    try {
      setLoading(true);
      setError('');
      const res = await api.post('/verify-email/resend', { email });
      setResendMessage(res.data.message);
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to resend the code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-split-page">
      <div className="auth-image-half">
        <div className="auth-image-frame">
          <div className="auth-image-placeholder">
            <span>Email Verification</span>
          </div>
        </div>
      </div>

      <div className="auth-form-half">
        <div className="auth-form-container">
          <h1>Verify Your Email</h1>
          <p>{message}</p>
          <form onSubmit={handleSubmit} className="auth-form">
            <label>
              Email
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>
            <label>
              Verification Code
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
              />
            </label>
            {error && <p className="form-error">{error}</p>}
            {resendMessage && <p className="form-success">{resendMessage}</p>}
            <button type="submit" disabled={loading}>
              {loading ? 'Verifying…' : 'Verify Email'}
            </button>
            <button type="button" onClick={handleResend} disabled={loading} style={{ marginTop: '12px' }}>
              {loading ? 'Sending…' : 'Resend Code'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default VerifyEmail;
