CREATE EXTENSION IF NOT EXISTS pgcrypto;

DROP TABLE IF EXISTS playlist_tracks CASCADE;
DROP TABLE IF EXISTS playlists CASCADE;
DROP TABLE IF EXISTS tracks CASCADE;

CREATE TABLE tracks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title varchar(200) NOT NULL,
  artist varchar(120) NOT NULL,
  album varchar(200) NOT NULL,
  genre varchar(20) NOT NULL CHECK (genre IN ('electronic', 'rock', 'jazz', 'hip-hop', 'classical')),
  bpm integer CHECK (bpm IS NULL OR (bpm BETWEEN 40 AND 240)),
  duration_sec integer NOT NULL CHECK (duration_sec BETWEEN 1 AND 3600),
  release_year integer NOT NULL CHECK (release_year BETWEEN 1 AND 9999),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (title, artist, album)
);

CREATE TABLE playlists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(150) NOT NULL,
  owner_name varchar(120) NOT NULL,
  is_public boolean NOT NULL DEFAULT true,
  track_count integer NOT NULL DEFAULT 0 CHECK (track_count >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (name, owner_name)
);

CREATE TABLE playlist_tracks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  playlist_id uuid NOT NULL REFERENCES playlists(id) ON DELETE CASCADE,
  track_id uuid NOT NULL REFERENCES tracks(id) ON DELETE RESTRICT,
  position integer NOT NULL CHECK (position > 0),
  added_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (playlist_id, track_id),
  UNIQUE (playlist_id, position)
);

CREATE INDEX idx_tracks_title ON tracks (title);
CREATE INDEX idx_tracks_artist ON tracks (artist);
CREATE INDEX idx_tracks_genre ON tracks (genre);
CREATE INDEX idx_playlists_owner_name ON playlists (owner_name);
CREATE INDEX idx_playlist_tracks_playlist_id ON playlist_tracks (playlist_id);
CREATE INDEX idx_playlist_tracks_track_id ON playlist_tracks (track_id);
