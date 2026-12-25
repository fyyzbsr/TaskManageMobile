import type { Priority, Task, TaskInput } from './types';

/** expo-sqlite'ın kullandığımız alt kümesi. Testlerde node:sqlite ile taklit edilir. */
export interface Db {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params: (string | number | null)[]): Promise<unknown>;
  getAllAsync<T>(sql: string, params: (string | number | null)[]): Promise<T[]>;
}

export async function migrate(db: Db): Promise<void> {
  const [{ user_version }] = await db.getAllAsync<{ user_version: number }>('PRAGMA user_version', []);
  if (user_version < 1) {
    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        priority INTEGER NOT NULL DEFAULT 1 CHECK (priority BETWEEN 0 AND 3),
        position INTEGER NOT NULL,
        done INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL,
        completed_at INTEGER
      );
      CREATE INDEX IF NOT EXISTS ix_tasks_order ON tasks (done, priority, position);
      CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
      PRAGMA user_version = 1;
    `);
  }
}

interface Row {
  id: number;
  title: string;
  note: string;
  priority: number;
  position: number;
  done: number;
  created_at: number;
  completed_at: number | null;
}

const toTask = (r: Row): Task => ({
  id: r.id,
  title: r.title,
  note: r.note,
  priority: r.priority as Priority,
  position: r.position,
  done: r.done === 1,
  createdAt: r.created_at,
  completedAt: r.completed_at,
});

/** Yeni ya da önceliği değişen kayıt, kendi grubunun sonuna gider. */
const NEXT_POSITION = '(SELECT COALESCE(MAX(position), 0) + 1 FROM tasks)';

export function createRepository(db: Db) {
  return {
    async listActive(): Promise<Task[]> {
      const rows = await db.getAllAsync<Row>(
        'SELECT * FROM tasks WHERE done = 0 ORDER BY priority DESC, position ASC',
        [],
      );
      return rows.map(toTask);
    },

    async listDone(): Promise<Task[]> {
      const rows = await db.getAllAsync<Row>(
        'SELECT * FROM tasks WHERE done = 1 ORDER BY completed_at DESC, id DESC LIMIT 200',
        [],
      );
      return rows.map(toTask);
    },

    async add(input: TaskInput): Promise<void> {
      const title = input.title.trim();
      if (!title) return;
      await db.runAsync(
        `INSERT INTO tasks (title, note, priority, position, created_at) VALUES (?, ?, ?, ${NEXT_POSITION}, ?)`,
        [title, input.note.trim(), input.priority, Date.now()],
      );
    },

    async update(id: number, input: TaskInput): Promise<void> {
      const title = input.title.trim();
      if (!title) return;
      await db.runAsync(
        `UPDATE tasks SET title = ?, note = ?,
           position = CASE WHEN priority = ? THEN position ELSE ${NEXT_POSITION} END,
           priority = ?
         WHERE id = ?`,
        [title, input.note.trim(), input.priority, input.priority, id],
      );
    },

    async setDone(id: number, done: boolean): Promise<void> {
      await db.runAsync('UPDATE tasks SET done = ?, completed_at = ? WHERE id = ?', [
        done ? 1 : 0,
        done ? Date.now() : null,
        id,
      ]);
    },

    /** Aynı öncelik grubundaki komşusuyla yer değiştirir. */
    async move(id: number, direction: 'up' | 'down'): Promise<void> {
      const active = await this.listActive();
      const index = active.findIndex((t) => t.id === id);
      const current = active[index];
      const other = active[index + (direction === 'up' ? -1 : 1)];
      if (!current || !other || current.priority !== other.priority) return;
      // Tek UPDATE: yarım kalmış bir takas oluşamaz.
      await db.runAsync(
        'UPDATE tasks SET position = CASE id WHEN ? THEN ? ELSE ? END WHERE id IN (?, ?)',
        [current.id, other.position, current.position, current.id, other.id],
      );
    },

    async remove(id: number): Promise<void> {
      await db.runAsync('DELETE FROM tasks WHERE id = ?', [id]);
    },

    /** Silmeyi geri alır: kaydı aynı kimlik ve sırayla geri yazar. */
    async restore(t: Task): Promise<void> {
      await db.runAsync(
        `INSERT OR REPLACE INTO tasks (id, title, note, priority, position, done, created_at, completed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [t.id, t.title, t.note, t.priority, t.position, t.done ? 1 : 0, t.createdAt, t.completedAt],
      );
    },

    async clearDone(): Promise<void> {
      await db.runAsync('DELETE FROM tasks WHERE done = 1', []);
    },

    async getSetting(key: string): Promise<string | null> {
      const rows = await db.getAllAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', [key]);
      return rows[0]?.value ?? null;
    },

    async setSetting(key: string, value: string): Promise<void> {
      await db.runAsync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [key, value]);
    },
  };
}

export type Repository = ReturnType<typeof createRepository>;
