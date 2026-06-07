import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api.js';
import { useAuth } from '../store/authContext.jsx';

const Profile = () => {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [profileData, setProfileData] = useState({
    username: '',
    email: '',
    fullName: '',
    bio: '',
    profilePhoto: null,
  });
  const [photoPreview, setPhotoPreview] = useState(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [editMode, setEditMode] = useState(false);

  useEffect(() => {
    if (user) {
      setProfileData({
        username: user.username || '',
        email: user.email || '',
        fullName: user.fullName || '',
        bio: user.bio || '',
        profilePhoto: user.profilePhoto || null,
      });
      setRemovePhoto(false);
      setPhotoPreview(user.profilePhoto || null);
    }
  }, [user]);

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result);
        setProfileData((prev) => ({ ...prev, profilePhoto: file }));
        setRemovePhoto(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemovePhoto = () => {
    setPhotoPreview(null);
    setProfileData((prev) => ({ ...prev, profilePhoto: null }));
    setRemovePhoto(true);
  };

  const handleProfileChange = (e) => {
    const { name, value } = e.target;
    setProfileData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData((prev) => ({ ...prev, [name]: value }));
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const formData = new FormData();
      formData.append('username', profileData.username);
      formData.append('email', profileData.email);
      formData.append('fullName', profileData.fullName);
      formData.append('bio', profileData.bio);
      if (removePhoto) {
        formData.append('removeProfilePhoto', 'true');
      }
      if (profileData.profilePhoto instanceof File) {
        formData.append('profilePhoto', profileData.profilePhoto);
      }

      const response = await api.put('/profile/update', formData);
      const updatedUser = response.data?.user;
      if (updatedUser) {
        setProfileData((prev) => ({
          ...prev,
          email: updatedUser.email,
          fullName: updatedUser.fullName || '',
          bio: updatedUser.bio || '',
          profilePhoto: updatedUser.profilePhoto || null,
        }));
        setPhotoPreview(updatedUser.profilePhoto || null);
        setRemovePhoto(false);
        if (updateUser) {
          updateUser({
            email: updatedUser.email,
            fullName: updatedUser.fullName,
            bio: updatedUser.bio,
            profilePhoto: updatedUser.profilePhoto || null,
          });
        }
      }

      setSuccess('Profile updated successfully!');
      setEditMode(false);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update profile.');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setError('New passwords do not match.');
      setLoading(false);
      return;
    }

    if (passwordData.newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      setLoading(false);
      return;
    }

    try {
      await api.post('/profile/change-password', {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword,
      });
      setSuccess('Password changed successfully!');
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to change password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="profile-page">
      <div className="profile-container">
        <h1>My Profile</h1>

        {/* Personal Information Section */}
        <section className="profile-section">
          <h2>Personal Information</h2>
          {editMode ? (
            <form onSubmit={handleUpdateProfile} className="profile-form">
              <div className="form-group photo-group">
                <label>Profile Photo</label>
                <div className="photo-preview">
                  {photoPreview ? (
                    <img src={photoPreview} alt="Profile" />
                  ) : (
                    <div className="photo-placeholder">No photo</div>
                  )}
                </div>
                <input type="file" accept="image/*" onChange={handlePhotoChange} />
                {photoPreview && (
                  <button type="button" className="btn-secondary" onClick={handleRemovePhoto}>
                    Remove Photo
                  </button>
                )}
              </div>

              <div className="form-group">
                <label>Username</label>
                <input
                  type="text"
                  name="username"
                  value={profileData.username}
                  onChange={handleProfileChange}
                  disabled
                />
              </div>

              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  name="email"
                  value={profileData.email}
                  onChange={handleProfileChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Full Name</label>
                <input
                  type="text"
                  name="fullName"
                  value={profileData.fullName}
                  onChange={handleProfileChange}
                  placeholder="Enter your full name"
                />
              </div>

              <div className="form-group">
                <label>Bio</label>
                <textarea
                  name="bio"
                  value={profileData.bio}
                  onChange={handleProfileChange}
                  placeholder="Tell us about yourself"
                  rows="4"
                />
              </div>

              {error && <p className="form-error">{error}</p>}
              {success && <p className="form-success">{success}</p>}

              <div className="form-actions">
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? 'Saving...' : 'Save Changes'}
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setEditMode(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div className="profile-info">
              <div className="info-item">
                <div className="photo-display">
                  {photoPreview ? (
                    <img src={photoPreview} alt="Profile" />
                  ) : (
                    <div className="photo-placeholder">No photo</div>
                  )}
                </div>
              </div>
              <div className="info-item">
                <span className="label">Username:</span>
                <span className="value">{profileData.username}</span>
              </div>
              <div className="info-item">
                <span className="label">Email:</span>
                <span className="value">{profileData.email}</span>
              </div>
              <div className="info-item">
                <span className="label">Full Name:</span>
                <span className="value">{profileData.fullName || 'Not set'}</span>
              </div>
              <div className="info-item">
                <span className="label">Bio:</span>
                <span className="value">{profileData.bio || 'Not set'}</span>
              </div>
              <div className="info-item">
                <span className="label">Role:</span>
                <span className="value">{user?.role || 'user'}</span>
              </div>
              <button
                className="btn-primary"
                onClick={() => setEditMode(true)}
              >
                Edit Profile
              </button>
            </div>
          )}
        </section>

        {user?.role === 'admin' && (
          <section className="profile-section admin-section">
            <h2>Admin Tools</h2>
            <p>As an admin, you can manage photo approvals, uploads, and removals from the database.</p>
            <div className="admin-actions" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
              <button type="button" className="btn-primary" onClick={() => navigate('/admin')}>
                Open Admin Dashboard
              </button>
              <button type="button" className="btn-secondary" onClick={() => navigate('/upload')}>
                Upload Photo
              </button>
              <button type="button" className="btn-secondary" onClick={() => navigate('/gallery')}>
                Browse Gallery
              </button>
            </div>
          </section>
        )}

        {/* Change Password Section */}
        <section className="profile-section">
          <h2>Change Password</h2>
          <form onSubmit={handleChangePassword} className="profile-form">
            <div className="form-group">
              <label>Current Password</label>
              <input
                type="password"
                name="currentPassword"
                value={passwordData.currentPassword}
                onChange={handlePasswordChange}
                required
              />
            </div>

            <div className="form-group">
              <label>New Password</label>
              <input
                type="password"
                name="newPassword"
                value={passwordData.newPassword}
                onChange={handlePasswordChange}
                required
              />
            </div>

            <div className="form-group">
              <label>Confirm New Password</label>
              <input
                type="password"
                name="confirmPassword"
                value={passwordData.confirmPassword}
                onChange={handlePasswordChange}
                required
              />
            </div>

            {error && <p className="form-error">{error}</p>}
            {success && <p className="form-success">{success}</p>}

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </section>

        {/* Logout Section */}
        <section className="profile-section">
          <h2>Account</h2>
          <button
            className="btn-danger"
            onClick={() => {
              logout();
              navigate('/');
            }}
          >
            Logout
          </button>
        </section>
      </div>
    </div>
  );
};

export default Profile;