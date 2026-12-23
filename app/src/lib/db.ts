import * as SQLite from 'expo-sqlite';

export type Plant = {
  id: number;
  nickname: string;
  species: string;
  confidence: number;
  location: string;
  cover_uri: string | null;
  created_at: number;
};

export type PlantPhoto = {
  id: number;
  plant_id: number;
  uri: string;
  created_at: number;
};

export type Entry = {
  id: number;
  plant_id: number;
  role: 'user' | 'assistant';
  text: string;
  image_uri: string | null;
  created_at: number;
};

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function getDb() {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('gardener.db');
      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        PRAGMA foreign_keys = ON;
        CREATE TABLE IF NOT EXISTS plants (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          nickname TEXT NOT NULL,
          species TEXT NOT NULL,
          confidence REAL NOT NULL DEFAULT 0,
          location TEXT NOT NULL DEFAULT '',
          cover_uri TEXT,
          created_at INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS entries (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          plant_id INTEGER NOT NULL REFERENCES plants(id) ON DELETE CASCADE,
          role TEXT NOT NULL,
          text TEXT NOT NULL DEFAULT '',
          image_uri TEXT,
          created_at INTEGER NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_entries_plant ON entries(plant_id, id);
        CREATE TABLE IF NOT EXISTS plant_photos (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          plant_id INTEGER NOT NULL REFERENCES plants(id) ON DELETE CASCADE,
          uri TEXT NOT NULL,
          created_at INTEGER NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_photos_plant ON plant_photos(plant_id, id);
        CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL);
      `);
      return db;
    })();
  }
  return dbPromise;
}

export async function listPlants(): Promise<Plant[]> {
  const db = await getDb();
  return db.getAllAsync('SELECT * FROM plants ORDER BY created_at DESC');
}

export async function getPlant(id: number): Promise<Plant | null> {
  const db = await getDb();
  return db.getFirstAsync<Plant>('SELECT * FROM plants WHERE id = ?', id);
}

export async function createPlant(p: Omit<Plant, 'id' | 'created_at'>): Promise<number> {
  const db = await getDb();
  const r = await db.runAsync(
    'INSERT INTO plants (nickname, species, confidence, location, cover_uri, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    p.nickname,
    p.species,
    p.confidence,
    p.location,
    p.cover_uri,
    Date.now(),
  );
  return r.lastInsertRowId;
}

export async function updatePlant(id: number, p: Pick<Plant, 'nickname' | 'species' | 'confidence' | 'location'>) {
  const db = await getDb();
  await db.runAsync('UPDATE plants SET nickname = ?, species = ?, confidence = ?, location = ? WHERE id = ?', p.nickname, p.species, p.confidence, p.location, id);
}

export async function updatePlantCover(id: number, uri: string) {
  const db = await getDb();
  await db.runAsync('UPDATE plants SET cover_uri = ? WHERE id = ?', uri, id);
}

export async function deletePlant(id: number) {
  const db = await getDb();
  await db.runAsync('DELETE FROM plants WHERE id = ?', id);
}

export async function listPhotos(plantId: number): Promise<PlantPhoto[]> {
  const db = await getDb();
  return db.getAllAsync<PlantPhoto>('SELECT * FROM plant_photos WHERE plant_id = ? ORDER BY id ASC', plantId);
}

export async function addPhoto(plantId: number, uri: string): Promise<PlantPhoto> {
  const db = await getDb();
  const created_at = Date.now();
  const r = await db.runAsync('INSERT INTO plant_photos (plant_id, uri, created_at) VALUES (?, ?, ?)', plantId, uri, created_at);
  return { id: r.lastInsertRowId, plant_id: plantId, uri, created_at };
}

export async function deletePhoto(id: number) {
  const db = await getDb();
  await db.runAsync('DELETE FROM plant_photos WHERE id = ?', id);
}

export async function listEntries(plantId: number): Promise<Entry[]> {
  const db = await getDb();
  return db.getAllAsync<Entry>('SELECT * FROM entries WHERE plant_id = ? ORDER BY id ASC', plantId);
}

export async function addEntry(e: Omit<Entry, 'id' | 'created_at'>): Promise<Entry> {
  const db = await getDb();
  const created_at = Date.now();
  const r = await db.runAsync(
    'INSERT INTO entries (plant_id, role, text, image_uri, created_at) VALUES (?, ?, ?, ?, ?)',
    e.plant_id,
    e.role,
    e.text,
    e.image_uri,
    created_at,
  );
  return { ...e, id: r.lastInsertRowId, created_at };
}

export async function updateEntryText(id: number, text: string) {
  const db = await getDb();
  await db.runAsync('UPDATE entries SET text = ? WHERE id = ?', text, id);
}

export async function getSetting(key: string): Promise<string | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM kv WHERE key = ?', key);
  return row?.value ?? null;
}

export async function setSetting(key: string, value: string) {
  const db = await getDb();
  await db.runAsync('INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)', key, value);
}
