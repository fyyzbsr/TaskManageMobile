import * as SQLite from 'expo-sqlite';
import { createRepository, migrate, type Db, type Repository } from './repository';

let repository: Promise<Repository> | null = null;

/** Uygulama ve widget arka plan görevi aynı bağlantıyı paylaşır. */
export function getRepository(): Promise<Repository> {
  repository ??= (async () => {
    const db = (await SQLite.openDatabaseAsync('gorevvakti.db')) as unknown as Db;
    await migrate(db);
    return createRepository(db);
  })().catch((error) => {
    repository = null; // sonraki çağrı yeniden denesin
    throw error;
  });
  return repository;
}
