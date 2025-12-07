import * as SQLite from 'expo-sqlite';

export const CURRENT_VERSION = 1;

interface Migration {
  version: number;
  name: string;
  up: (db: SQLite.SQLiteDatabase) => Promise<void>;
}

const migrations: Migration[] = [
  {
    version: 1,
    name: 'initial_schema',
    up: async (db: SQLite.SQLiteDatabase) => {
      console.log('Running migration v1: initial_schema');
      
      // Read schema from SQL file
      const schema = `
        -- FOLDERS/NOTEBOOKS
        CREATE TABLE IF NOT EXISTS folders (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            parent_id TEXT,
            icon TEXT DEFAULT 'folder',
            color TEXT DEFAULT '#667eea',
            position INTEGER DEFAULT 0,
            created_at INTEGER NOT NULL,
            updated_at INTEGER NOT NULL,
            FOREIGN KEY (parent_id) REFERENCES folders(id) ON DELETE CASCADE
        );

        -- NOTES
        CREATE TABLE IF NOT EXISTS notes (
            id TEXT PRIMARY KEY,
            folder_id TEXT NOT NULL,
            title TEXT NOT NULL,
            content TEXT,
            note_type TEXT DEFAULT 'text' CHECK(note_type IN ('text', 'checklist', 'canvas')),
            is_pinned INTEGER DEFAULT 0,
            is_archived INTEGER DEFAULT 0,
            created_at INTEGER NOT NULL,
            updated_at INTEGER NOT NULL,
            FOREIGN KEY (folder_id) REFERENCES folders(id) ON DELETE CASCADE
        );

        -- TAGS
        CREATE TABLE IF NOT EXISTS tags (
            id TEXT PRIMARY KEY,
            name TEXT UNIQUE NOT NULL,
            color TEXT DEFAULT '#667eea',
            created_at INTEGER NOT NULL
        );

        -- NOTE_TAGS
        CREATE TABLE IF NOT EXISTS note_tags (
            note_id TEXT NOT NULL,
            tag_id TEXT NOT NULL,
            PRIMARY KEY (note_id, tag_id),
            FOREIGN KEY (note_id) REFERENCES notes(id) ON DELETE CASCADE,
            FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
        );

        -- LIST ITEMS
        CREATE TABLE IF NOT EXISTS list_items (
            id TEXT PRIMARY KEY,
            note_id TEXT NOT NULL,
            content TEXT NOT NULL,
            quantity REAL,
            unit TEXT,
            item_name TEXT,
            price REAL,
            is_completed INTEGER DEFAULT 0,
            position INTEGER DEFAULT 0,
            created_at INTEGER NOT NULL,
            updated_at INTEGER NOT NULL,
            FOREIGN KEY (note_id) REFERENCES notes(id) ON DELETE CASCADE
        );

        -- ATTACHMENTS
        CREATE TABLE IF NOT EXISTS attachments (
            id TEXT PRIMARY KEY,
            note_id TEXT NOT NULL,
            file_type TEXT NOT NULL CHECK(file_type IN ('image', 'audio', 'canvas')),
            file_path TEXT NOT NULL,
            file_size INTEGER NOT NULL,
            duration INTEGER,
            thumbnail_path TEXT,
            created_at INTEGER NOT NULL,
            FOREIGN KEY (note_id) REFERENCES notes(id) ON DELETE CASCADE
        );

        -- INDEXES
        CREATE INDEX IF NOT EXISTS idx_folders_parent ON folders(parent_id);
        CREATE INDEX IF NOT EXISTS idx_folders_position ON folders(position);
        CREATE INDEX IF NOT EXISTS idx_notes_folder ON notes(folder_id);
        CREATE INDEX IF NOT EXISTS idx_notes_updated ON notes(updated_at DESC);
        CREATE INDEX IF NOT EXISTS idx_notes_pinned ON notes(is_pinned, updated_at DESC);
        CREATE INDEX IF NOT EXISTS idx_list_items_note ON list_items(note_id);
        CREATE INDEX IF NOT EXISTS idx_list_items_position ON list_items(note_id, position);
        CREATE INDEX IF NOT EXISTS idx_attachments_note ON attachments(note_id);
        CREATE INDEX IF NOT EXISTS idx_note_tags_note ON note_tags(note_id);
        CREATE INDEX IF NOT EXISTS idx_note_tags_tag ON note_tags(tag_id);
      `;

      await db.execAsync(schema);
      console.log('✅ Migration v1 completed');
    },
  },
];

/**
 * Get current database version
 */
async function getCurrentVersion(db: SQLite.SQLiteDatabase): Promise<number> {
  try {
    const result = await db.getFirstAsync<{ user_version: number }>(
      'PRAGMA user_version;'
    );
    return result?.user_version || 0;
  } catch (error) {
    console.error('Error getting database version:', error);
    return 0;
  }
}

/**
 * Set database version
 */
async function setVersion(db: SQLite.SQLiteDatabase, version: number): Promise<void> {
  await db.execAsync(`PRAGMA user_version = ${version};`);
}

/**
 * Run all pending migrations
 */
export async function runMigrations(db: SQLite.SQLiteDatabase): Promise<void> {
  const currentVersion = await getCurrentVersion(db);
  
  console.log(`📊 Current database version: ${currentVersion}`);
  console.log(`📊 Target database version: ${CURRENT_VERSION}`);

  if (currentVersion === CURRENT_VERSION) {
    console.log('✅ Database is up to date');
    return;
  }

  // Run pending migrations
  const pendingMigrations = migrations.filter(m => m.version > currentVersion);

  if (pendingMigrations.length === 0) {
    console.log('✅ No pending migrations');
    return;
  }

  console.log(`🔄 Running ${pendingMigrations.length} migration(s)...`);

  for (const migration of pendingMigrations) {
    try {
      await db.execAsync('BEGIN TRANSACTION;');
      await migration.up(db);
      await setVersion(db, migration.version);
      await db.execAsync('COMMIT;');
      console.log(`✅ Migration ${migration.version} (${migration.name}) completed`);
    } catch (error) {
      await db.execAsync('ROLLBACK;');
      console.error(`❌ Migration ${migration.version} failed:`, error);
      throw error;
    }
  }

  console.log('✅ All migrations completed successfully');
}
