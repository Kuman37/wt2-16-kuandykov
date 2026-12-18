import * as service from '../services/items.service.js';

export const trackSchema = {
  title: { type: 'string', required: true, min: 2, max: 200 },
  artist: { type: 'string', required: true, min: 2, max: 120 },
  genre: {
    type: 'enum',
    required: true,
    values: ['electronic', 'rock', 'jazz', 'hip-hop', 'classical'],
  },
  bpm: { type: 'number', required: true, min: 40, max: 240 },
  durationSec: { type: 'integer', required: true, min: 1, max: 7200 },
  status: {
    type: 'enum',
    required: true,
    values: ['draft', 'published', 'archived'],
  },
  releaseDate: { type: 'date', required: true },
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
    track: { status: 'draft', genre: 'electronic' },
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
  res.json(result);
}

export function apiShow(req, res) {
  res.json(req.item);
}
