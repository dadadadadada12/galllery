// Backend entry point for the Express server
require('dotenv').config();
require('./config/google');
const http = require('http');
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const routes = require('./routes');
const errorHandler = require('./middleware/errorHandler');
const { syncModels, User, ChatMessage, Photo } = require('./models');
const passport = require('passport');

const app = express();

// Configure allowed client origins (support common dev ports)
const allowedOrigins = [process.env.CLIENT_URL || 'http://localhost:5174', 'http://localhost:5174'].filter(Boolean);
app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('CORS policy: Origin not allowed'));
  },
  credentials: true,
}));

// Helmet: permit cross-origin resource loading for images (dev-friendly)
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', process.env.SERVER_URL || 'http://localhost:5000'],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      connectSrc: ["'self'", process.env.SERVER_URL || 'http://localhost:5000'],
    },
  },
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

app.use(passport.initialize());

app.use('/api', routes);
app.use(errorHandler);

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

const formatMessage = (message) => ({
  id: message.id,
  content: message.content,
  parentId: message.parentId,
  photoAttachmentId: message.photoAttachmentId,
  createdAt: message.createdAt,
  updatedAt: message.updatedAt,
  user: message.User ? {
    id: message.User.id,
    username: message.User.username,
    avatar: message.User.avatar,
  } : null,
  photo: message.Photo ? {
    id: message.Photo.id,
    title: message.Photo.title,
    filename: message.Photo.filename,
  } : null,
});

const authenticateSocket = async (socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error('Authentication error'));

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findByPk(decoded.id);
    if (!user) return next(new Error('Authentication error'));
    socket.user = user;
    next();
  } catch (error) {
    next(new Error('Authentication error'));
  }
};

io.use(authenticateSocket);

io.on('connection', (socket) => {
  socket.on('chatMessage:create', async (payload) => {
    try {
      const { content, parentId, photoAttachmentId } = payload || {};
      if (!content || !content.trim()) return;

      const message = await ChatMessage.create({
        content: content.trim(),
        parentId: parentId || null,
        photoAttachmentId: photoAttachmentId || null,
        userId: socket.user.id,
      });

      const savedMessage = await ChatMessage.findByPk(message.id, {
        include: [
          { model: User, attributes: ['id', 'username', 'avatar'] },
          { model: Photo, attributes: ['id', 'title', 'filename'] },
        ],
      });

      const formatted = formatMessage(savedMessage);
      io.emit('chatMessage:new', formatted);
    } catch (error) {
      console.error('Socket chat creation failed', error);
    }
  });
});

app.set('io', io);

const PORT = process.env.PORT || 5000;

(async () => {
  try {
    await syncModels();
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Unable to initialize the database:', err);
    process.exit(1);
  }
})();

module.exports = app;
 