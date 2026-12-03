import React, { useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from '../store/authContext.jsx';
import api from '../services/api.js';

const formatTimestamp = (value) => {
  if (!value) return '';
  const date = new Date(value);
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const userColors = [
  '#3b82f6',
  '#10b981',
  '#f97316',
  '#8b5cf6',
  '#ec4899',
  '#22c55e',
  '#2563eb',
  '#fb7185',
  '#f59e0b',
  '#14b8a6',
];

const getUserColor = (identifier) => {
  const key = String(identifier || 'anonymous');
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = key.charCodeAt(i) + ((hash << 5) - hash);
  }
  return userColors[Math.abs(hash) % userColors.length];
};

const Chat = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [replyTo, setReplyTo] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [status, setStatus] = useState('');
  const [expandedReplyId, setExpandedReplyId] = useState(null);
  const [replyDrafts, setReplyDrafts] = useState({});
  const socketRef = useRef(null);

  useEffect(() => {
    api.get('/chat/messages')
      .then((res) => setMessages(res.data))
      .catch(() => setStatus('Unable to load chat history.'));

    api.get('/photos')
      .then((res) => {
        const list = res.data?.photos || res.data || [];
        setPhotos(Array.isArray(list) ? list.slice(0, 20) : []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) return undefined;
    const token = localStorage.getItem('token');
    const socketUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/api\/?$/, '');
    const socket = io(socketUrl, {
      auth: { token },
      transports: ['websocket'],
    });

    socket.on('connect_error', (error) => {
      setStatus(`Socket error: ${error.message}`);
    });

    socket.on('chatMessage:new', (message) => {
      setMessages((prev) => {
        if (!message?.id) return prev;
        const existing = prev.find((item) => item.id === message.id);
        if (existing) return prev;
        return addMessageToThread(prev, message);
      });
    });

    socketRef.current = socket;
    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [user]);

  const addMessageToThread = (thread, message) => {
    if (!message.parentId) {
      return [...thread, { ...message, replies: message.replies || [] }];
    }
    return thread.map((item) => {
      if (item.id === message.parentId) {
        return { ...item, replies: [...(item.replies || []), { ...message, replies: [] }] };
      }
      return { ...item, replies: item.replies ? addMessageToThread(item.replies, message) : item.replies };
    });
  };

  const sendMessage = async () => {
    if (!draft.trim()) {
      setStatus('Type a message before sending.');
      return;
    }

    const payload = {
      content: draft.trim(),
      parentId: replyTo?.id || null,
      photoAttachmentId: selectedPhoto?.id || null,
    };

    setStatus('Sending...');
    try {
      await api.post('/chat/messages', payload);
      setDraft('');
      setReplyTo(null);
      setSelectedPhoto(null);
      setStatus('Message sent.');
    } catch (err) {
      setStatus('Unable to send message.');
    }
  };

  const sendInlineReply = async (parentMessageId) => {
    const replyText = replyDrafts[parentMessageId]?.trim();
    if (!replyText) return;

    const payload = {
      content: replyText,
      parentId: parentMessageId,
      photoAttachmentId: null,
    };

    try {
      await api.post('/chat/messages', payload);
      setReplyDrafts((prev) => ({ ...prev, [parentMessageId]: '' }));
      setExpandedReplyId(null);
    } catch (err) {
      setStatus('Unable to send reply.');
    }
  };

  const renderMessage = (message, level = 0) => {
    const userColor = getUserColor(message.user?.username || message.user?.id || 'unknown');
    const isReplyExpanded = expandedReplyId === message.id;
    const replyText = replyDrafts[message.id] || '';
    const isSentByCurrentUser = user?.id === message.user?.id;

    return (
      <div key={message.id} className={`chat-message ${isSentByCurrentUser ? 'sent' : 'received'}`} style={{ marginLeft: level * 20, '--user-color': userColor }}>
        <div className="chat-message-header">
          <div className="chat-avatar" style={{ backgroundColor: userColor }}>{message.user?.username?.charAt(0).toUpperCase() || 'U'}</div>
          <div>
            <div className="chat-username" style={{ color: userColor }}>{message.user?.username || 'Unknown'}</div>
            <div className="chat-meta">{formatTimestamp(message.createdAt)}</div>
          </div>
        </div>
        <div className="chat-content">{message.content}</div>
        {message.photo && (
          <div className="chat-photo-preview">
            <img src={message.photo.filename} alt={message.photo.title} />
            <div className="chat-photo-label">Attached: {message.photo.title || 'Gallery photo'}</div>
          </div>
        )}
        
        <div className={`chat-inline-reply ${isReplyExpanded ? 'expanded' : 'compact'}`}>
          {!isReplyExpanded ? (
            <button
              type="button"
              className="reply-trigger"
              onClick={() => setExpandedReplyId(message.id)}
            >
              Reply
            </button>
          ) : (
            <div className="reply-input-row">
              <input
                type="text"
                className="reply-input"
                placeholder="Type your reply..."
                value={replyText}
                onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [message.id]: e.target.value }))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    sendInlineReply(message.id);
                  } else if (e.key === 'Escape') {
                    setExpandedReplyId(null);
                  }
                }}
                autoFocus
              />
              <button
                type="button"
                className="reply-send"
                onClick={() => sendInlineReply(message.id)}
                title="Send reply"
              >
                ↳
              </button>
            </div>
          )}
        </div>

        {message.replies?.length > 0 && (
          <div className="chat-replies">
            {message.replies.map((reply) => renderMessage(reply, level + 1))}
          </div>
        )}
      </div>
    );
  };

  const replyPreview = replyTo ? (
    <div className="chat-reply-preview">
      <div><strong>Replying to:</strong> {replyTo.user?.username || 'Unknown'}</div>
      <div>{replyTo.content}</div>
      <button type="button" onClick={() => setReplyTo(null)}>Cancel reply</button>
    </div>
  ) : null;

  return (
    <section className="chat-page">
      <div className="chat-panel">
        <div className="chat-header">
          <div>
            <h1>Group Chat</h1>
            <p>Chat with authenticated members, reply in threads, and attach gallery photos.</p>
          </div>
          <div className="chat-status">{status}</div>
        </div>

        <div className="chat-grid">
          <div className="chat-room">
            {messages.length > 0 ? messages.map((message) => renderMessage(message)) : <div className="empty-state">No chat history yet.</div>}
          </div>

          <aside className="chat-sidebar">
            <div className="chat-box">
              {replyPreview}
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type your message..."
                rows={5}
              />
              <div className="chat-attachment-row">
                <div className="attachment-selected">
                  {selectedPhoto ? (
                    <>
                      <span>Attached photo:</span>
                      <strong>{selectedPhoto.title || `Photo ${selectedPhoto.id}`}</strong>
                      <button type="button" onClick={() => setSelectedPhoto(null)}>Remove</button>
                    </>
                  ) : (
                    <span>No photo attached</span>
                  )}
                </div>
                <button type="button" onClick={sendMessage} className="send-button">Send message</button>
              </div>
            </div>

            <section className="photo-picker">
              <h2>Attach gallery photo</h2>
              <div className="photo-picker-grid">
                {photos.map((photo) => (
                  <button
                    type="button"
                    key={photo.id}
                    className={selectedPhoto?.id === photo.id ? 'selected' : ''}
                    onClick={() => setSelectedPhoto(photo)}
                  >
                    <img src={photo.filename} alt={photo.title} loading="lazy" />
                  </button>
                ))}
              </div>
            </section>
          </aside>
        </div>
      </div>
    </section>
  );
};

export default Chat;
