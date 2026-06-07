import React from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Home from './pages/Home.jsx';
import Gallery from './pages/Gallery.jsx';
import Upload from './pages/Upload.jsx';
import PhotoDetail from './pages/PhotoDetail.jsx';
import Profile from './pages/Profile.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import Chat from './pages/Chat.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import VerifyEmail from './pages/VerifyEmail.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import Oauth from './pages/Oauth.jsx';
import { useAuth } from './store/authContext.jsx';

function App() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const hideNavbar = ['/login', '/register', '/forgot-password'].includes(location.pathname);

  const protectRoute = (component) => {
    if (loading) return <div className="page-loading" style={{ minHeight: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#cbd5e1' }}>Loading...</div>;
    return user ? component : <Login />;
  };

  return (
    <div className="app" data-theme={undefined}>
      {!hideNavbar && <Navbar />}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/gallery" element={<Gallery />} />
        <Route path="/photo/:id" element={<PhotoDetail />} />
        <Route path="/upload" element={loading ? <div className="page-loading" style={{ minHeight: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#cbd5e1' }}>Loading...</div> : (user?.role === 'admin' ? <Upload /> : <Gallery />)} />
        <Route path="/profile" element={protectRoute(<Profile />)} />
        <Route path="/chat" element={protectRoute(<Chat />)} />
        <Route path="/admin" element={loading ? <div className="page-loading" style={{ minHeight: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#cbd5e1' }}>Loading...</div> : (user?.role === 'admin' ? <AdminDashboard /> : <Gallery />)} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/oauth" element={<Oauth />} />
      </Routes>
    </div>
  );
}
export default App;