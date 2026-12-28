import { Router } from 'express';
import {
  apiList,
  apiShow,
  apiCreate,
  apiUpdate,
  apiDelete,
  trackSchema,
} from '../controllers/items.controller.js';
import { apiCalculate } from '../controllers/calculator.controller.js';
import { loadItem } from '../middlewares/load-item.js';
import { validate } from '../middlewares/validate.js';
import { getHistory, clearHistory } from '../models/calculation-history.repository.js';
import { validateLimit } from '../lib/validate.js';
import * as playlistRepo from '../models/playlists.repository.js';
import { genresReport } from '../models/reports.repository.js';
import { searchTracks } from '../services/itunes.client.js';

const router = Router();

router.get('/tracks', apiList);
router.get('/tracks/:id', loadItem, apiShow);
router.post('/tracks', validate(trackSchema), apiCreate);
router.put('/tracks/:id', validate(trackSchema), apiUpdate);
router.delete('/tracks/:id', apiDelete);
router.get('/tracks/:id/playlists', async (req, res) => {
  const track = await import('../models/items.repository.js').then((repo) => repo.findById(req.params.id));
  if (!track) {
    const error = new Error('Track not found');
    error.status = 404;
    throw error;
  }
  res.json(track.playlists);
});
router.post('/tracks/:id/playlists', async (req, res) => {
  const { playlistId, position } = req.body ?? {};
  if (!playlistId || !Number.isInteger(position) || position < 1) {
    const error = new Error('playlistId and a positive integer position are required');
    error.status = 400;
    throw error;
  }
  const { findById } = await import('../models/items.repository.js');
  const track = await findById(req.params.id);
  if (!track) {
    const error = new Error('Track not found');
    error.status = 404;
    throw error;
  }
  const result = await playlistRepo.addTrackToPlaylist(playlistId, req.params.id, position);
  if (result.status === 'playlist-not-found') {
    const error = new Error('Playlist not found');
    error.status = 404;
    throw error;
  }
  res.status(201).json(result.row);
});
router.get('/tracks/:id/children', async (req, res) => {
  const { findById } = await import('../models/items.repository.js');
  const track = await findById(req.params.id);
  if (!track) {
    const error = new Error('Track not found');
    error.status = 404;
    throw error;
  }
  res.json(track.playlists);
});
router.get('/playlists/:id/tracks', async (req, res) => {
  const playlist = await playlistRepo.findPlaylistById(req.params.id);
  if (!playlist) {
    const error = new Error('Playlist not found');
    error.status = 404;
    throw error;
  }
  res.json(await playlistRepo.findTracks(req.params.id));
});
router.post('/playlists/:id/tracks', async (req, res) => {
  const { trackId, position } = req.body ?? {};
  if (!trackId || !Number.isInteger(position) || position < 1) {
    const error = new Error('trackId and a positive integer position are required');
    error.status = 400;
    throw error;
  }
  const result = await playlistRepo.addTrackToPlaylist(req.params.id, trackId, position);
  if (result.status === 'playlist-not-found') {
    const error = new Error('Playlist not found');
    error.status = 404;
    throw error;
  }
  if (result.status === 'track-not-found') {
    const error = new Error('Track not found');
    error.status = 404;
    throw error;
  }
  res.status(201).json(result.row);
});
router.get('/reports/genres', async (req, res) => {
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  if (
    (req.query.from && !datePattern.test(String(req.query.from))) ||
    (req.query.to && !datePattern.test(String(req.query.to)))
  ) {
    const error = new Error('Date range must use YYYY-MM-DD');
    error.status = 400;
    throw error;
  }
  res.json(await genresReport({ from: req.query.from, to: req.query.to }));
});
router.get('/external/music', async (req, res) => {
  const cleaned = typeof req.query.q === 'string' ? req.query.q : '';
  res.json(await searchTracks(cleaned));
});
router.get('/calculate', apiCalculate);
router.get('/history', async (req, res) => {
  const limitCheck = validateLimit(req.query.limit);
  if (!limitCheck.ok) {
    return res.status(400).json({
      error: 'ValidationError',
      details: { limit: limitCheck.error },
    });
  }
  return res.json(await getHistory(limitCheck.value));
});
router.delete('/history', async (_req, res) => {
  await clearHistory();
  return res.sendStatus(204);
});

export default router;
