const mongoose = require('mongoose');
const Note = require('../models/Note');
const appEvents = require('../events/appEvents');
const { ApiError, asyncHandler } = require('../utils/helpers');

const ensureValidId = (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) throw new ApiError(400, `Invalid note id: ${id}`);
};

// Owners see only their notes; admins may access any note
const ownershipFilter = (req, extra = {}) =>
  req.user.role === 'admin' ? extra : { ...extra, owner: req.user.id };

/**
 * GET /api/notes
 */
exports.getNotes = asyncHandler(async (req, res) => {
  const notes = await Note.find({ owner: req.user.id }).sort({ createdAt: 1 });
  res.json(notes);
});

/**
 * GET /api/notes/:id
 */
exports.getNote = asyncHandler(async (req, res) => {
  ensureValidId(req.params.id);
  const note = await Note.findOne(ownershipFilter(req, { _id: req.params.id }));
  if (!note) throw new ApiError(404, 'Note not found');
  res.json(note);
});

/**
 * POST /api/notes  { title, content }
 */
exports.createNote = asyncHandler(async (req, res) => {
  const { title, content } = req.body || {};
  const note = await Note.create({ title, content, owner: req.user.id });
  appEvents.emit('note:created', note);
  res.status(201).json(note);
});

/**
 * PUT /api/notes/:id  { title?, content? }
 */
exports.updateNote = asyncHandler(async (req, res) => {
  ensureValidId(req.params.id);
  const { title, content } = req.body || {};
  const updates = {};
  if (title !== undefined) updates.title = title;
  if (content !== undefined) updates.content = content;
  if (!Object.keys(updates).length) throw new ApiError(400, 'Provide title and/or content to update');

  const note = await Note.findOneAndUpdate(ownershipFilter(req, { _id: req.params.id }), updates, {
    new: true,
    runValidators: true,
  });
  if (!note) throw new ApiError(404, 'Note not found');
  appEvents.emit('note:updated', note);
  res.json(note);
});

/**
 * DELETE /api/notes/:id
 */
exports.deleteNote = asyncHandler(async (req, res) => {
  ensureValidId(req.params.id);
  const note = await Note.findOneAndDelete(ownershipFilter(req, { _id: req.params.id }));
  if (!note) throw new ApiError(404, 'Note not found');
  appEvents.emit('note:deleted', { id: note.id, owner: req.user.username });
  res.json({ message: 'Note deleted', id: note.id });
});
