-- Creating user table

CREATE TABLE IF NOT EXISTS user(
id INT NOT NULL AUTO_INCREMENT,
username VARCHAR(255) NOT NULL UNIQUE,
password VARCHAR(60) NOT NULL,
name VARCHAR(255),
email VARCHAR(255) NOT NULL UNIQUE,
role SET('admin','content_creator','inactive') DEFAULT 'content_creator',
PRIMARY KEY(id)
);

-- Creating layout table

CREATE TABLE IF NOT EXISTS layout(
id INT NOT NULL AUTO_INCREMENT,
name VARCHAR(255) NOT NULL,
duration SMALLINT NOT NULL DEFAULT 15,
layout_data JSON NOT NULL,
user_id INT DEFAULT 1000,
PRIMARY KEY(id),
FOREIGN KEY(user_id) 
REFERENCES user(id)
 ON DELETE SET DEFAULT
);

-- Creating content table

CREATE TABLE IF NOT EXISTS content(
id INT NOT NULL AUTO_INCREMENT,
name VARCHAR(255) NOT NULL,
duration INT NOT NULL DEFAULT 15,
start_time DATETIME(0) ON update now(),
end_time DATETIME(0),
content_data JSON NOT NULL,
user_id INT DEFAULT 1000,
layout_id INT,
PRIMARY KEY(id),
FOREIGN KEY(user_id) REFERENCES user(id) ON DELETE SET DEFAULT,
FOREIGN KEY(layout_id) REFERENCES layout(id) ON DELETE CASCADE
);

-- Creating session table
-- One row per logged-in browser. The cookie holds a random token and only its
-- SHA-256 hash (64 hex chars) is stored here, so a leaked DB can't log anyone in.
-- Deleting a user deletes their sessions (ON DELETE CASCADE).

CREATE TABLE IF NOT EXISTS session(
id CHAR(64) NOT NULL,
user_id INT NOT NULL,
expires_at DATETIME NOT NULL,
PRIMARY KEY(id),
FOREIGN KEY(user_id) REFERENCES user(id) ON DELETE CASCADE
);
