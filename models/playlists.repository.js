import { pool } from '../db/pool.js';

export async function findPlaylistById(id) {
  const result = await pool.query(
    `SELECT id, name, owner_name AS "ownerName", is_public AS "isPublic",
            track_count AS "trackCount", created_at AS "createdAt", updated_at AS "updatedAt"
     FROM playlists WHERE id=$1`,
    [id],
  );
  return result.rows[0] ?? null;
}

export async function findTracks(playlistId) {
  const result = await pool.query(
    `SELECT t.*, pt.position, pt.added_at
     FROM playlist_tracks pt
     JOIN tracks t ON t.id=pt.track_id
     WHERE pt.playlist_id=$1
     ORDER BY pt.position`,
    [playlistId],
  );
  return result.rows;
}

export async function addTrackToPlaylist(playlistId, trackId, position) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT id FROM playlists WHERE id=$1 FOR UPDATE', [playlistId]);
    const playlist = await client.query(
      'SELECT track_count FROM playlists WHERE id=$1',
      [playlistId],
    );
    if (playlist.rowCount === 0) {
      await client.query('ROLLBACK');
      return { status: 'playlist-not-found' };
    }
    const track = await client.query('SELECT id FROM tracks WHERE id=$1', [trackId]);
    if (track.rowCount === 0) {
      await client.query('ROLLBACK');
      return { status: 'track-not-found' };
    }
    const insert = await client.query(
      `INSERT INTO playlist_tracks (playlist_id, track_id, position)
       VALUES ($1,$2,$3) RETURNING *`,
      [playlistId, trackId, position],
    );
    await client.query(
      'UPDATE playlists SET track_count=track_count+1, updated_at=now() WHERE id=$1',
      [playlistId],
    );
    await client.query('COMMIT');
    return { status: 'created', row: insert.rows[0] };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
