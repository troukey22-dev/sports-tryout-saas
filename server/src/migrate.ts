import Database from 'better-sqlite3';

const db = new Database('./database.db');

console.log('Creating/updating database tables...');

// Create sports table
db.exec(`
  CREATE TABLE IF NOT EXISTS sports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    positions TEXT NOT NULL,
    action_types TEXT NOT NULL,
    created_at INTEGER NOT NULL DEFAULT (unixepoch())
  );
`);

// Create players table
db.exec(`
  CREATE TABLE IF NOT EXISTS players (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    jersey_number TEXT NOT NULL,
    position TEXT NOT NULL,
    created_at INTEGER NOT NULL DEFAULT (unixepoch())
  );
`);

// Seed default sports if they don't exist (needed for foreign key constraints)
const sportsCount = db.prepare("SELECT COUNT(*) as count FROM sports").get() as { count: number };
if (sportsCount.count === 0) {
  console.log('Seeding default sports...');
  const insertSport = db.prepare(`
    INSERT INTO sports (name, positions, action_types)
    VALUES (?, ?, ?)
  `);

  insertSport.run(
    'Basketball',
    JSON.stringify(['Guard', 'Forward', 'Center']),
    JSON.stringify(['Shot', 'Assist', 'Rebound', 'Block', 'Steal', 'Turnover'])
  );

  insertSport.run(
    'Volleyball',
    JSON.stringify(['Libero', 'Setter', 'Outside Hitter', 'Middle Blocker', 'Opposite']),
    JSON.stringify(['Serve', 'Attack', 'Block', 'Dig', 'Set', 'Ace'])
  );

  console.log('✓ Seeded default sports (Basketball, Volleyball)');
}

// Check if videos table needs migration
const tableInfo = db.prepare("PRAGMA table_info(videos)").all() as Array<{ name: string }>;
const hasSportId = tableInfo.some(col => col.name === 'sport_id');

if (tableInfo.length > 0 && !hasSportId) {
  console.log('Migrating videos table to add sport_id...');

  // Backup existing data
  db.exec(`
    CREATE TABLE IF NOT EXISTS videos_backup AS SELECT * FROM videos;
  `);

  // Drop tags table first (foreign key constraint)
  db.exec(`DROP TABLE IF EXISTS tags;`);

  // Drop old videos table
  db.exec(`DROP TABLE IF EXISTS videos;`);

  // Create new table with sport_id
  db.exec(`
    CREATE TABLE videos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL UNIQUE,
      original_name TEXT NOT NULL,
      sport_id INTEGER NOT NULL DEFAULT 1,
      uploaded_at INTEGER NOT NULL DEFAULT (unixepoch()),
      FOREIGN KEY (sport_id) REFERENCES sports(id)
    );
  `);

  // Restore data if backup exists
  const backupCount = db.prepare("SELECT COUNT(*) as count FROM videos_backup").get() as { count: number };
  if (backupCount.count > 0) {
    db.exec(`
      INSERT INTO videos (id, filename, original_name, sport_id, uploaded_at)
      SELECT id, filename, original_name, 1, uploaded_at FROM videos_backup;
    `);
    console.log(`✓ Migrated ${backupCount.count} videos (defaulted to Basketball)`);
  }

  // Drop backup
  db.exec(`DROP TABLE IF EXISTS videos_backup;`);

  // Recreate tags table
  db.exec(`
    CREATE TABLE tags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      player_id INTEGER NOT NULL,
      video_id INTEGER NOT NULL,
      timestamp INTEGER NOT NULL,
      action_type TEXT,
      notes TEXT,
      created_at INTEGER NOT NULL DEFAULT (unixepoch()),
      FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE,
      FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE
    );
  `);
} else if (tableInfo.length === 0) {
  // Create new videos table
  db.exec(`
    CREATE TABLE videos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL UNIQUE,
      original_name TEXT NOT NULL,
      sport_id INTEGER NOT NULL,
      uploaded_at INTEGER NOT NULL DEFAULT (unixepoch()),
      FOREIGN KEY (sport_id) REFERENCES sports(id)
    );
  `);
}

// Create tags table
db.exec(`
  CREATE TABLE IF NOT EXISTS tags (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    player_id INTEGER NOT NULL,
    video_id INTEGER NOT NULL,
    timestamp INTEGER NOT NULL,
    action_type TEXT,
    notes TEXT,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE,
    FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE
  );
`);

console.log('✓ Database tables created/updated successfully!');

db.close();
