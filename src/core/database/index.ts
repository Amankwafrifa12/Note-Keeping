import * as SQLite from 'expo-sqlite';
import * as FileSystem from 'expo-file-system/legacy';
import { runMigrations } from './migrations';

const DB_NAME = 'shopnote.db';
const DB_VERSION = 1;

let db: SQLite.SQLiteDatabase | null = null;

/**
 * Initialize the database connection and run migrations
 */
export async function initializeDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (db) {
    return db;
  }

  try {
    console.log('📦 Initializing ShopNote database...');
    
    // Open database connection
    db = await SQLite.openDatabaseAsync(DB_NAME);
    
    // Enable foreign keys
    await db.execAsync('PRAGMA foreign_keys = ON;');
    
    // Run migrations
    await runMigrations(db);
    
    console.log('✅ Database initialized successfully');
    return db;
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    throw error;
  }
}

/**
 * Get the active database instance
 */
export function getDatabase(): SQLite.SQLiteDatabase {
  if (!db) {
    throw new Error('Database not initialized. Call initializeDatabase() first.');
  }
  return db;
}

/**
 * Close the database connection
 */
export async function closeDatabase(): Promise<void> {
  if (db) {
    await db.closeAsync();
    db = null;
    console.log('🔒 Database connection closed');
  }
}

/**
 * Execute a raw SQL query (use with caution)
 */
export async function executeQuery(
  query: string,
  params: any[] = []
): Promise<SQLite.SQLiteRunResult> {
  const database = getDatabase();
  return await database.runAsync(query, params);
}

/**
 * Execute a SELECT query and return all results
 */
export async function executeSelect<T = any>(
  query: string,
  params: any[] = []
): Promise<T[]> {
  const database = getDatabase();
  return await database.getAllAsync<T>(query, params);
}

/**
 * Execute a SELECT query and return first result
 */
export async function executeSelectOne<T = any>(
  query: string,
  params: any[] = []
): Promise<T | null> {
  const database = getDatabase();
  return await database.getFirstAsync<T>(query, params);
}

/**
 * Execute multiple queries in a transaction
 */
export async function executeTransaction(
  callback: (tx: SQLite.SQLiteDatabase) => Promise<void>
): Promise<void> {
  const database = getDatabase();
  
  try {
    await database.execAsync('BEGIN TRANSACTION;');
    await callback(database);
    await database.execAsync('COMMIT;');
  } catch (error) {
    await database.execAsync('ROLLBACK;');
    throw error;
  }
}

/**
 * Delete the entire database (for testing/reset)
 */
export async function deleteDatabase(): Promise<void> {
  await closeDatabase();
  const dbPath = `${FileSystem.documentDirectory}SQLite/${DB_NAME}`;
  
  try {
    const fileInfo = await FileSystem.getInfoAsync(dbPath);
    if (fileInfo.exists) {
      await FileSystem.deleteAsync(dbPath);
      console.log('🗑️ Database deleted');
    }
  } catch (error) {
    console.error('Failed to delete database:', error);
  }
}

/**
 * Get database file size
 */
export async function getDatabaseSize(): Promise<number> {
  const dbPath = `${FileSystem.documentDirectory}SQLite/${DB_NAME}`;
  
  try {
    const fileInfo = await FileSystem.getInfoAsync(dbPath);
    return fileInfo.exists && 'size' in fileInfo ? fileInfo.size : 0;
  } catch (error) {
    console.error('Failed to get database size:', error);
    return 0;
  }
}

export { DB_VERSION };
