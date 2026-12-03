const jwt = require('jsonwebtoken');
const appEvents = require('../events/appEvents');
const { parseCookies } = require('../utils/helpers');

const DEFAULT_ROOM = 'general';
const MAX_MESSAGE_LENGTH = 500;
const cleanRoom = (r) => String(r || DEFAULT_ROOM).trim().toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 30) || DEFAULT_ROOM;

module.exports = (io) => {
  // Socket authentication: a valid JWT is required to connect
  // (sent as auth: { token } from the client, or via the "token" cookie)
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || parseCookies(socket.handshake.headers.cookie).token;
    if (!token) return next(new Error('No token provided'));
    try {
      socket.user = jwt.verify(token, process.env.JWT_SECRET);
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const { username } = socket.user;
    console.log(`User connected: ${socket.id} (${username})`);

    const joinRoom = (room) => {
      room = cleanRoom(room);
      if (socket.data.room) {
        socket.leave(socket.data.room);
        socket.to(socket.data.room).emit('system', `${username} left ${socket.data.room}`);
      }
      socket.join(room);
      socket.data.room = room;
      console.log(`${socket.id} joined room ${room}`);
      socket.emit('system', `You joined #${room}`);
      socket.to(room).emit('system', `${username} joined #${room}`);
    };

    joinRoom(DEFAULT_ROOM);

    socket.on('joinRoom', joinRoom);

    socket.on('chatMessage', (text, ack) => {
      text = String(text ?? '').trim();
      if (!text) return typeof ack === 'function' && ack({ ok: false, error: 'Empty message' });
      if (text.length > MAX_MESSAGE_LENGTH) text = text.slice(0, MAX_MESSAGE_LENGTH);

      const message = { room: socket.data.room, username, text, at: new Date().toISOString() };
      io.to(message.room).emit('chatMessage', message);
      appEvents.emit('chat:message', message); // logged by the EventEmitter listener
      if (typeof ack === 'function') ack({ ok: true });
    });

    socket.on('typing', () => socket.to(socket.data.room).emit('typing', username));

    socket.on('disconnect', (reason) => {
      console.log(`User disconnected: ${socket.id} (${username}) - ${reason}`);
      if (socket.data.room) socket.to(socket.data.room).emit('system', `${username} left`);
    });
  });
};
