import { pool } from '../db/pool.js';

export async function genresReport({ from, to }) {
  const conditions = [];
  const values = [];
  if (from) {
    values.push(from);
    conditions.push(`pt.added_at >= $${values.length}::timestamptz`);
  }
  if (to) {
    values.push(to);
    conditions.push(`pt.added_at < ($${values.length}::timestamptz + interval '1 day')`);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const result = await pool.query(
    `SELECT t.genre,
            COUNT(*)::int AS track_count,
            ROUND(AVG(t.duration_sec))::int AS average_duration_sec
     FROM playlist_tracks pt
     INNER JOIN tracks t ON t.id = pt.track_id
     ${where}
     GROUP BY t.genre
     ORDER BY track_count DESC, t.genre ASC`,
    values,
  );
  return result.rows;
}
