// Event-driven features using Node's built-in EventEmitter.
// Controllers emit domain events; listeners here handle logging / side effects
// so the request handlers stay small and decoupled.
const EventEmitter = require('events');

class AppEvents extends EventEmitter {}
const appEvents = new AppEvents();

const ts = () => new Date().toISOString();

appEvents.on('user:registered', (user) => {
  console.log(`[event ${ts()}] user:registered -> ${user.username} <${user.email}> (role: ${user.role})`);
});

appEvents.on('user:login', (user) => {
  console.log(`[event ${ts()}] user:login -> ${user.username}`);
});

appEvents.on('auth:failed', ({ email, reason }) => {
  console.warn(`[event ${ts()}] auth:failed -> ${email || 'unknown'} (${reason})`);
});

appEvents.on('note:created', (note) => {
  console.log(`[event ${ts()}] note:created -> "${note.title}" by ${note.owner}`);
});

appEvents.on('note:updated', (note) => {
  console.log(`[event ${ts()}] note:updated -> "${note.title}"`);
});

appEvents.on('note:deleted', ({ id, owner }) => {
  console.log(`[event ${ts()}] note:deleted -> ${id} by ${owner}`);
});

appEvents.on('chat:message', ({ room, username, text }) => {
  console.log(`[${room}] ${username}: ${text}`);
});

module.exports = appEvents;
