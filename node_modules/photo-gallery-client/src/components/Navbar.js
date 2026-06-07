
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../store/authContext';
import { useTheme } from '../store/themeContext';
import SearchBar from './SearchBar';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  return (
    <nav className="navbar">
      <Link to="/" className="logo">ግንቦት 2/2023</Link>
      <SearchBar />
      <div className="nav-links">
        <Link to="/gallery">Gallery</Link>
        {user && <Link to="/upload">Upload</Link>}
        {user && <Link to="/profile">Profile</Link>}
        {user?.role === 'admin' && <Link to="/admin">Admin</Link>}
        <button onClick={toggleTheme}>{theme === 'light' ? '🌙' : '☀️'}</button>
        {user ? (
          <button onClick={() => { logout(); navigate('/'); }}>Logout</button>
        ) : (
          <Link to="/login">Login</Link>
        )}
      </div>
    </nav>
  );
};
export default Navbar;