import { openDb } from '../src/db.js';

const db = openDb(process.env.SLOVO_DB);
const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all();
console.log('TABLES:', tables.map((t) => t.name).join(', '));
const mig = db.prepare('SELECT id FROM schema_migrations ORDER BY id').all();
console.log('MIGRATIONS:', mig.map((m) => m.id).join(', '));
const cols = db.prepare('PRAGMA table_info(lessons)').all();
console.log('LESSON COLS:', cols.map((c) => c.name).join(', '));
