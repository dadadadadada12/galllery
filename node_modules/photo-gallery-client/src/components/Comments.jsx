import React, { useState, useEffect } from 'react';
import api from '../services/api.js';
import { useAuth } from '../store/authContext.jsx';

const Comments = ({ photoId }) => {
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const { user } = useAuth();

  useEffect(() => { api.get(`/comments/${photoId}`).then(res => setComments(res.data)); }, [photoId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await api.post('/comments', { content: newComment, photoId });
    setComments([...comments, res.data]);
    setNewComment('');
  };

  return (
    <div className="comments-section">
      <h3>Comments</h3>
      {comments.map(c => (
        <div key={c.id} className="comment">
          <strong>{c.User?.username}</strong>: {c.content}
        </div>
      ))}
      {user && (
        <form onSubmit={handleSubmit}>
          <input value={newComment} onChange={e=>setNewComment(e.target.value)} placeholder="Add a comment..." required />
          <button type="submit">Post</button>
        </form>
      )}
    </div>
  );
};
export default Comments;