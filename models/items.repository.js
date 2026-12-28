import { pool } from '../db/pool.js';

const SORT_COLUMNS = {
  title: 't.title',
  artist: 't.artist',
  album: 't.album',
  bpm: 't.bpm',
  durationSec: 't.duration_sec',
  releaseYear: 't.release_year',
  createdAt: 't.created_at',
};

function mapTrack(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    artist: row.artist,
    album: row.album,
    genre: row.genre,
    bpm: row.bpm,
    durationSec: row.duration_sec,
    releaseYear: row.release_year,
    createdAt: row.created_at?.toISOString(),
    updatedAt: row.updated_at?.toISOString(),
  };
}

export async function findAll({ q = '', genre = '', sort = 'createdAt', order = 'desc', page = 1, limit = 20 }) {
  const conditions = [];
  const values = [];
  if (q) {
    values.push(`%${q}%`);
    conditions.push(`(t.title ILIKE $${values.length} OR t.artist ILIKE $${values.length} OR t.album ILIKE $${values.length})`);
  }
  if (genre) {
    values.push(genre);
    conditions.push(`t.genre = $${values.length}`);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const sortColumn = SORT_COLUMNS[sort] ?? SORT_COLUMNS.createdAt;
  const sortDirection = order === 'asc' ? 'ASC' : 'DESC';
  const offset = (page - 1) * limit;
  values.push(limit, offset);

  const dataResult = await pool.query(
    `SELECT t.* FROM tracks t ${where}
     ORDER BY ${sortColumn} ${sortDirection}
     LIMIT $${values.length - 1} OFFSET $${values.length}`,
    values,
  );
  const countValues = values.slice(0, values.length - 2);
  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total FROM tracks t ${where}`,
    countValues,
  );

  return {
    items: dataResult.rows.map(mapTrack),
    total: countResult.rows[0].total,
  };
}

export async function findById(id) {
  const result = await pool.query(
    `SELECT t.*, COALESCE(
       json_agg(json_build_object(
         'id', p.id,
         'name', p.name,
         'ownerName', p.owner_name,
         'position', pt.position,
         'addedAt', pt.added_at
       ) ORDER BY pt.position) FILTER (WHERE p.id IS NOT NULL),
       '[]'::json
     ) AS playlists
     FROM tracks t
     LEFT JOIN playlist_tracks pt ON pt.track_id = t.id
     LEFT JOIN playlists p ON p.id = pt.playlist_id
     WHERE t.id = $1
     GROUP BY t.id`,
    [id],
  );
  if (!result.rows[0]) return null;
  return { ...mapTrack(result.rows[0]), playlists: result.rows[0].playlists };
}

export async function create(item) {
  const result = await pool.query(
    `INSERT INTO tracks (title, artist, album, genre, bpm, duration_sec, release_year)
     VALUES ($1,$2,$3,$4,$5,$6,$7)
     RETURNING *`,
    [item.title, item.artist, item.album, item.genre, item.bpm, item.durationSec, item.releaseYear],
  );
  return mapTrack(result.rows[0]);
}

export async function updateById(id, patch) {
  const result = await pool.query(
    `UPDATE tracks
     SET title=$2, artist=$3, album=$4, genre=$5, bpm=$6,
         duration_sec=$7, release_year=$8, updated_at=now()
     WHERE id=$1
     RETURNING *`,
    [id, patch.title, patch.artist, patch.album, patch.genre, patch.bpm,
      patch.durationSec, patch.releaseYear],
  );
  return mapTrack(result.rows[0]);
}

export async function deleteById(id) {
  const result = await pool.query('DELETE FROM tracks WHERE id=$1 RETURNING id', [id]);
  return result.rowCount > 0;
}
