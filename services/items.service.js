import crypto from 'node:crypto';
import * as repo from '../models/items.repository.js';

const ALLOWED_SORT_FIELDS = new Set([
  'title',
  'artist',
  'album',
  'bpm',
  'durationSec',
  'releaseYear',
  'createdAt',
]);
const ALLOWED_ORDERS = new Set(['asc', 'desc']);
const ALLOWED_GENRES = new Set(['electronic', 'rock', 'jazz', 'hip-hop', 'classical']);

export class ConflictError extends Error {
  constructor(message, field = null) {
    super(message);
    this.name = 'ConflictError';
    this.status = 409;
    this.field = field;
  }
}

export class QueryValidationError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = 'ValidationError';
    this.status = 400;
    this.details = details;
  }
}

export function normalizeQuery(query = {}) {
  const errors = {};
  const q = typeof query.q === 'string' ? query.q.trim() : '';
  const genre = typeof query.genre === 'string' ? query.genre.trim() : '';
  const sort =
    typeof query.sort === 'string' && query.sort.trim() !== ''
      ? query.sort.trim()
      : query.sort === undefined
        ? 'createdAt'
        : '';
  const order =
    typeof query.order === 'string' && query.order.trim() !== ''
      ? query.order.trim()
      : query.order === undefined
        ? 'desc'
        : '';

  if (query.q !== undefined && typeof query.q !== 'string') {
    errors.q = 'Invalid search query';
  }
  if (query.genre !== undefined && typeof query.genre !== 'string') {
    errors.genre = 'Invalid genre filter';
  }
  if (genre && !ALLOWED_GENRES.has(genre)) {
    errors.genre = 'Invalid genre filter';
  }
  if (!ALLOWED_SORT_FIELDS.has(sort)) {
    errors.sort = 'Invalid sort field';
  }
  if (!ALLOWED_ORDERS.has(order)) {
    errors.order = 'Invalid sort order';
  }

  let page = 1;
  if (query.page !== undefined && String(query.page).trim() !== '') {
    page = Number(query.page);
    if (!Number.isInteger(page) || page < 1) {
      errors.page = 'Page must be a positive integer';
    }
  }

  let limit = 20;
  if (query.limit !== undefined && String(query.limit).trim() !== '') {
    limit = Number(query.limit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      errors.limit = 'Limit must be an integer between 1 and 100';
    }
  }

  if (Object.keys(errors).length > 0) {
    throw new QueryValidationError('Invalid query parameters', errors);
  }

  return { q, genre, sort, order, page, limit };
}

function compareValues(a, b, field, order) {
  const dir = order === 'asc' ? 1 : -1;
  const valA = a[field];
  const valB = b[field];
  if (typeof valA === 'number' && typeof valB === 'number') {
    return (valA - valB) * dir;
  }
  return String(valA).localeCompare(String(valB)) * dir;
}

export async function listTracks(rawQuery = {}) {
  const params = normalizeQuery(rawQuery);
  const all = await repo.findAll();

  const filtered = all.filter((track) => {
    if (params.q) {
      const needle = params.q.toLowerCase();
      const hay = `${track.title} ${track.artist} ${track.album}`.toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    if (params.genre && track.genre !== params.genre) return false;
    return true;
  });

  filtered.sort((a, b) => compareValues(a, b, params.sort, params.order));

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / params.limit));
  const offset = (params.page - 1) * params.limit;
  const items = filtered.slice(offset, offset + params.limit);

  return {
    items,
    meta: {
      total,
      page: params.page,
      limit: params.limit,
      totalPages,
      q: params.q,
      genre: params.genre,
      sort: params.sort,
      order: params.order,
    },
  };
}

export async function getTrackById(id) {
  return repo.findById(id);
}

async function assertUniqueTrack(title, artist, album, excludeId = null) {
  const all = await repo.findAll();
  const keyTitle = title.trim().toLowerCase();
  const keyArtist = artist.trim().toLowerCase();
  const keyAlbum = album.trim().toLowerCase();
  const duplicate = all.find(
    (item) =>
      item.id !== excludeId &&
      item.title.trim().toLowerCase() === keyTitle &&
      item.artist.trim().toLowerCase() === keyArtist &&
      item.album.trim().toLowerCase() === keyAlbum,
  );
  if (duplicate) {
    throw new ConflictError('A track with this title, artist, and album already exists', 'title');
  }
}

export async function createTrack(input) {
  await assertUniqueTrack(input.title, input.artist, input.album);
  const now = new Date().toISOString();
  const track = {
    id: crypto.randomUUID(),
    title: input.title.trim(),
    artist: input.artist.trim(),
    album: input.album.trim(),
    genre: input.genre,
    bpm: input.bpm === undefined || input.bpm === '' ? null : Number(input.bpm),
    durationSec: Number(input.durationSec),
    releaseYear: Number(input.releaseYear),
    createdAt: now,
    updatedAt: now,
  };
  return repo.create(track);
}

export async function updateTrack(id, input) {
  const existing = await repo.findById(id);
  if (!existing) return null;

  await assertUniqueTrack(input.title, input.artist, input.album, id);

  const patch = {
    title: input.title.trim(),
    artist: input.artist.trim(),
    album: input.album.trim(),
    genre: input.genre,
    bpm: input.bpm === undefined || input.bpm === '' ? null : Number(input.bpm),
    durationSec: Number(input.durationSec),
    releaseYear: Number(input.releaseYear),
    updatedAt: new Date().toISOString(),
  };

  return repo.updateById(id, patch);
}

export async function deleteTrack(id) {
  return repo.deleteById(id);
}
