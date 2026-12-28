INSERT INTO tracks (id, title, artist, album, genre, bpm, duration_sec, release_year, created_at, updated_at) VALUES
('11111111-1111-4111-8111-111111111101','Midnight Drive','Synthwave Collective','Neon Roads','electronic',120,215,2024,now(),now()),
('11111111-1111-4111-8111-111111111102','Iron Echoes','Northwind','Northern Lights','rock',138,248,2023,now(),now()),
('11111111-1111-4111-8111-111111111103','Velvet Rain','Blue Note Trio','After Hours','jazz',88,302,2022,now(),now()),
('11111111-1111-4111-8111-111111111104','City Lights','K-Flow','Late Night Stories','hip-hop',96,194,2025,now(),now()),
('11111111-1111-4111-8111-111111111105','Nocturne No. 4','Astana Chamber Ensemble','Kazakh Classics','classical',72,360,2021,now(),now()),
('11111111-1111-4111-8111-111111111106','Pulse Runner','Neon Drift','Velocity','electronic',128,205,2020,now(),now()),
('11111111-1111-4111-8111-111111111107','Desert Wind','Steppe Riders','Open Plains','rock',110,230,2025,now(),now()),
('11111111-1111-4111-8111-111111111108','Silent Horizon (Aliman Kuandykov)','Aliman Studio','Variant 16 Sessions','hip-hop',100,185,2026,now(),now()),
('11111111-1111-4111-8111-111111111109','Azure Morning','Riverside Ensemble','Morning Colors','jazz',82,278,2024,now(),now()),
('11111111-1111-4111-8111-111111111110','Crystal Lake','Arman Pavlodar','Glass Mountains','classical',64,420,2026,now(),now());

INSERT INTO playlists (id, name, owner_name, is_public, track_count, created_at, updated_at) VALUES
('22222222-2222-4222-8222-222222222201','Neon Night','Aliman Kuandykov',true,0,now(),now()),
('22222222-2222-4222-8222-222222222202','Rock Highway','Dana Karimova',true,0,now(),now()),
('22222222-2222-4222-8222-222222222203','Jazz Corner','Nurlan Yesen',false,0,now(),now()),
('22222222-2222-4222-8222-222222222204','Kazakh Mix','Aigerim Sadykova',true,0,now(),now()),
('22222222-2222-4222-8222-222222222205','Focus Classics','Aliman Kuandykov',true,0,now(),now());

INSERT INTO playlist_tracks (playlist_id, track_id, position) VALUES
('22222222-2222-4222-8222-222222222201','11111111-1111-4111-8111-111111111101',1),
('22222222-2222-4222-8222-222222222201','11111111-1111-4111-8111-111111111106',2),
('22222222-2222-4222-8222-222222222202','11111111-1111-4111-8111-111111111102',1),
('22222222-2222-4222-8222-222222222202','11111111-1111-4111-8111-111111111107',2),
('22222222-2222-4222-8222-222222222203','11111111-1111-4111-8111-111111111103',1),
('22222222-2222-4222-8222-222222222204','11111111-1111-4111-8111-111111111108',1),
('22222222-2222-4222-8222-222222222204','11111111-1111-4111-8111-111111111104',2),
('22222222-2222-4222-8222-222222222205','11111111-1111-4111-8111-111111111105',1);

UPDATE playlists p SET track_count = (
  SELECT count(*) FROM playlist_tracks pt WHERE pt.playlist_id = p.id
);
