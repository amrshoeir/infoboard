-- Dev seed data. Runs once, right after tables.sql, on a fresh database.
-- The bootstrap admin (id 1000) is NOT here: it comes from .env.
--
-- All dummy users share the dev password:  infoboard-dev
-- (stored below as a bcrypt hash, generated with bcrypt.hash('infoboard-dev', 10))
--
-- NOTE: dbInitialize.ts splits this file on semicolons, so never put one inside a comment or string.

-- users

INSERT INTO user(username,password,name,email,role) VALUES
('jdoe',    '$2b$10$ceJxXFCgNW5geRA30f6qrOETL8voN4ZQYTUFNZvWEbmFTTw7qMGQC','Jane Doe',      'jane.doe@example.com',      'admin'),
('bsmith',  '$2b$10$ceJxXFCgNW5geRA30f6qrOETL8voN4ZQYTUFNZvWEbmFTTw7qMGQC','Bob Smith',     'bob.smith@example.com',     'content_creator'),
('cnguyen', '$2b$10$ceJxXFCgNW5geRA30f6qrOETL8voN4ZQYTUFNZvWEbmFTTw7qMGQC','Chi Nguyen',    'chi.nguyen@example.com',    'content_creator'),
('dkovacs', '$2b$10$ceJxXFCgNW5geRA30f6qrOETL8voN4ZQYTUFNZvWEbmFTTw7qMGQC','Dora Kovacs',   'dora.kovacs@example.com',   'content_creator'),
('egarcia', '$2b$10$ceJxXFCgNW5geRA30f6qrOETL8voN4ZQYTUFNZvWEbmFTTw7qMGQC','Elena Garcia',  'elena.garcia@example.com',  'inactive'),
('fmuller', '$2b$10$ceJxXFCgNW5geRA30f6qrOETL8voN4ZQYTUFNZvWEbmFTTw7qMGQC','Felix Muller',  'felix.muller@example.com',  'inactive');

-- predefined layouts (layout_data mirrors src/lib/assets/layouts/<Name>/layout.json)

INSERT INTO layout(name,duration,layout_data,user_id) VALUES
('Image',  10, '{"description": "Simple image layout", "maxSize": "3 MB", "filepath": "Image/src/"}', 1000),
('Video',  30, '{"description": "Simple video layout, videos can be uploaded or referenced from youtube", "youtube": "", "maxSize": "10 MB", "filepath": "Video/src/"}', 1000),
('Gallery',15, '{"description": "Consists of 2-10 Images, each playing by its own time or all by a default time.", "maxCount": 5, "maxSize": "3 MB", "filepath": "Gallery/src/", "durationPerImg": 5, "defaultTransition": "fade"}', 1000);

-- content, using the sample media committed under src/lib/assets/layouts/*/src/
-- Deleting one of these in the UI deletes its media folder too (git checkout restores it).

INSERT INTO content(name,duration,start_time,end_time,content_data,user_id,layout_id) VALUES
('preview content', 12, NOW() - INTERVAL 1 DAY, NOW() + INTERVAL 30 DAY,
 '{"title": "A 9:16 placeholder image", "layout": "Image", "youtube": false, "path": "src/lib/assets/layouts/Image/src/preview content/", "file_names": ["d40575cb-b5b5-4c48-a707-a3c4ecada2a2.png"]}',
 (SELECT id FROM user WHERE username='bsmith'), (SELECT id FROM layout WHERE name='Image')),

('gallery content', 15, NOW() - INTERVAL 1 DAY, NOW() + INTERVAL 30 DAY,
 '{"title": "9:16 Gallery placeholder images", "layout": "Gallery", "youtube": false, "path": "src/lib/assets/layouts/Gallery/src/gallery content/", "file_names": ["3551cf24-e1a7-48fb-b87c-7bdaea1f054e.png", "ad5dfe92-174c-49c0-bd0c-e19b007e7a1c.png", "cb6c0002-da01-46cc-a9ee-cbfa302e2a16.png"], "durationArray": [5, 5, 5]}',
 (SELECT id FROM user WHERE username='cnguyen'), (SELECT id FROM layout WHERE name='Gallery')),

('preview', 20, NOW() - INTERVAL 1 DAY, NOW() + INTERVAL 30 DAY,
 '{"title": "Sample uploaded video", "layout": "Video", "youtube": false, "path": "src/lib/assets/layouts/Video/src/preview/", "file_names": ["vid1.mp4"]}',
 (SELECT id FROM user WHERE username='dkovacs'), (SELECT id FROM layout WHERE name='Video')),

-- expired on purpose: should appear in the content panel but NOT on the player
('expired notice', 10, NOW() - INTERVAL 10 DAY, NOW() - INTERVAL 1 DAY,
 '{"title": "Expired announcement (should not play)", "layout": "Image", "youtube": false, "path": "src/lib/assets/layouts/Image/src/preview/", "file_names": ["img1.png"]}',
 (SELECT id FROM user WHERE username='bsmith'), (SELECT id FROM layout WHERE name='Image'));
