import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../store/authContext.jsx';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const hideAuthLinksOnDashboard = location.pathname.startsWith('/admin');
  const hideNavbarOnAuthPages = ['/login', '/register'].includes(location.pathname);
  if (hideNavbarOnAuthPages) return null;
  return (
    <nav className="navbar">
      <Link to="/" className="logo">ግንቦት2/2023</Link>
      <div className="nav-links">
        <Link to="/">Home</Link>
        <Link to="/gallery">Gallery</Link>
        {user && user.role === 'admin' && <Link to="/upload">Upload</Link>}
        {user && <Link to="/profile">Profile</Link>}
        {user && <Link to="/chat">Chat</Link>}
        {user?.role === 'admin' && <Link to="/admin">Admin</Link>}
        {user ? (
          <button onClick={() => { logout(); navigate('/'); }}>Logout</button>
        ) : (
          !hideAuthLinksOnDashboard && (
            <>
              <Link to="/login">Login</Link>
              <Link to="/register">Register</Link>
            </>
          )
        )}
      </div>
    </nav>
  );
};
export default Navbar;