import * as service from '../services/items.service.js';
import { searchTracks } from '../services/itunes.client.js';

export const trackSchema = {
  title: { type: 'string', required: true, min: 2, max: 200 },
  artist: { type: 'string', required: true, min: 2, max: 120 },
  album: { type: 'string', required: true, min: 1, max: 200 },
  genre: {
    type: 'enum',
    required: true,
    values: ['electronic', 'rock', 'jazz', 'hip-hop', 'classical'],
  },
  bpm: { type: 'number', min: 40, max: 240 },
  durationSec: { type: 'integer', required: true, min: 1, max: 3600 },
  releaseYear: { type: 'integer', required: true, min: 1, max: 9999 },
};

const MESSAGES = {
  created: 'Track created',
  updated: 'Track updated',
  deleted: 'Track deleted',
};

export async function renderList(req, res) {
  const result = await service.listTracks(req.query);
  const message = MESSAGES[req.query.msg] ?? null;
  res.render('tracks/list', {
    title: 'Tracks — Variant 16',
    tracks: result.items,
    meta: result.meta,
    message,
  });
}

export function renderNewForm(_req, res) {
  res.render('tracks/form', {
    title: 'New Track',
    mode: 'create',
    track: { genre: 'electronic' },
    trackId: null,
    errors: {},
    conflictMessage: null,
  });
}

export async function createTrack(req, res) {
  const created = await service.createTrack(req.validatedBody);
  res.redirect(303, `/tracks/${created.id}?msg=created`);
}

export function renderShow(req, res) {
  const message = MESSAGES[req.query.msg] ?? null;
  res.render('tracks/show', {
    title: `${req.item.title} — Track`,
    track: req.item,
    message,
  });
}

export function renderEditForm(req, res) {
  res.render('tracks/form', {
    title: `Edit ${req.item.title}`,
    mode: 'edit',
    track: req.item,
    trackId: req.item.id,
    errors: {},
    conflictMessage: null,
  });
}

export async function updateTrack(req, res) {
  const updated = await service.updateTrack(req.params.id, req.validatedBody);
  res.redirect(303, `/tracks/${updated.id}?msg=updated`);
}

export async function deleteTrack(req, res) {
  await service.deleteTrack(req.params.id);
  res.redirect(303, '/tracks?msg=deleted');
}

export async function apiList(req, res) {
  const result = await service.listTracks(req.query);
  res.json({ data: result.items, meta: result.meta });
}

export async function apiShow(req, res) {
  if (req.query.include === 'external') {
    try {
      const external = await searchTracks(`${req.item.artist} ${req.item.title}`);
      return res.json({ ...req.item, external });
    } catch (error) {
      if (error.status) throw error;
      throw error;
    }
  }
  return res.json(req.item);
}

export async function apiCreate(req, res) {
  const created = await service.createTrack(req.validatedBody);
  res.status(201).location(`/api/tracks/${created.id}`).json(created);
}

export async function apiUpdate(req, res) {
  const updated = await service.updateTrack(req.params.id, req.validatedBody);
  if (!updated) {
    const error = new Error('Track not found');
    error.status = 404;
    throw error;
  }
  res.json(updated);
}

export async function apiDelete(req, res) {
  const deleted = await service.deleteTrack(req.params.id);
  if (!deleted) {
    const error = new Error('Track not found');
    error.status = 404;
    throw error;
  }
  res.status(204).send();
}
