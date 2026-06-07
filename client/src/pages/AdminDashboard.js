
import React, { useEffect, useState } from 'react';
import api from '../services/api';

const AdminDashboard = () => {
  const [stats, setStats] = useState({});
  const [pendingPhotos, setPendingPhotos] = useState([]);
  const [analytics, setAnalytics] = useState([]);

  useEffect(() => {
    api.get('/admin/stats').then(res => setStats(res.data));
    api.get('/admin/pending-photos').then(res => setPendingPhotos(res.data));
    api.get('/admin/analytics').then(res => setAnalytics(res.data));
  }, []);

  const approve = async (id) => {
    await api.put(`/admin/approve/${id}`);
    setPendingPhotos(prev => prev.filter(p => p.id !== id));
    setStats({...stats, pendingPhotos: stats.pendingPhotos-1});
  };

  return (
    <div className="admin-dashboard">
      <h2>Admin Dashboard</h2>
      <div className="stats-cards">
        <div>Users: {stats.totalUsers}</div>
        <div>Photos: {stats.totalPhotos}</div>
        <div>Pending: {stats.pendingPhotos}</div>
        <div>Views: {stats.totalViews}</div>
        <div>Downloads: {stats.totalDownloads}</div>
        <div>Storage: {(stats.storageUsed/(1024*1024)).toFixed(2)} MB</div>
      </div>
      <h3>Pending Approvals</h3>
      <div className="pending-photos">
        {pendingPhotos.map(p => (
          <div key={p.id}>
            <img src={p.filename} alt={p.title} width="100" />
            <button onClick={() => approve(p.id)}>Approve</button>
            <button onClick={() => api.put(`/admin/reject/${p.id}`)}>Reject</button>
          </div>
        ))}
      </div>
      <h3>Views Over Time</h3>
      <ul>{analytics.map((a,i) => <li key={i}>{a.date}: {a.count}</li>)}</ul>
    </div>
  );
};
export default AdminDashboard;