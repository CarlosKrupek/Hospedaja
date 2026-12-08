import * as SQLite from 'expo-sqlite';
import { hashPassword } from '../utils/security';
import { addDays, nightsBetween, todayISO } from '../utils/dates';
import { SEED_ACCOMMODATIONS } from './seedData';
import type { Role } from '../types';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

// Abre o banco uma única vez e reaproveita a conexão (singleton).
export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = openAndMigrate().catch((error: unknown) => {
      dbPromise = null; // permite tentar de novo
      throw error;
    });
  }
  return dbPromise;
}

async function openAndMigrate(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync('hospedaja.db');

  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('guest', 'owner', 'admin')),
      points INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS accommodations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_id INTEGER NOT NULL REFERENCES users(id),
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      type TEXT NOT NULL,
      cep TEXT,
      address TEXT NOT NULL,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      price REAL NOT NULL CHECK (price > 0),
      rooms_available INTEGER NOT NULL DEFAULT 1,
      max_guests INTEGER NOT NULL DEFAULT 2,
      photo_uri TEXT,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS reservations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      accommodation_id INTEGER NOT NULL REFERENCES accommodations(id),
      check_in TEXT NOT NULL,
      check_out TEXT NOT NULL,
      guests INTEGER NOT NULL,
      nights INTEGER NOT NULL,
      total REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'confirmada' CHECK (status IN ('confirmada', 'cancelada')),
      payment_method TEXT NOT NULL,
      card_last4 TEXT,
      transaction_id TEXT,
      receipt_code TEXT NOT NULL,
      points_earned INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      accommodation_id INTEGER NOT NULL REFERENCES accommodations(id),
      reservation_id INTEGER NOT NULL UNIQUE REFERENCES reservations(id),
      rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
      comment TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_acc_city ON accommodations(city);
    CREATE INDEX IF NOT EXISTS idx_res_user ON reservations(user_id);
    CREATE INDEX IF NOT EXISTS idx_res_acc ON reservations(accommodation_id);
  `);

  await seed(db);
  return db;
}

type SeedUser = [name: string, email: string, password: string, role: Role, points: number];

// Dados iniciais para testar o app (só roda com o banco vazio).
async function seed(db: SQLite.SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ total: number }>('SELECT COUNT(*) AS total FROM users');
  if (row && row.total > 0) return;

  const users: SeedUser[] = [
    ['Administrador', 'admin@hospedaja.com', 'admin123', 'admin', 0],
    ['Carlos Proprietário', 'dono@hospedaja.com', 'dono123', 'owner', 0],
    ['Ana Turista', 'turista@hospedaja.com', 'turista123', 'guest', 620],
  ];

  await db.withTransactionAsync(async () => {
    const ids: Partial<Record<Role, number>> = {};
    for (const [name, email, password, role, points] of users) {
      const hash = await hashPassword(password);
      const result = await db.runAsync(
        'INSERT INTO users (name, email, password_hash, role, points) VALUES (?, ?, ?, ?, ?)',
        [name, email, hash, role, points]
      );
      ids[role] = result.lastInsertRowId;
    }

    let firstId: number | null = null;
    for (const a of SEED_ACCOMMODATIONS) {
      const result = await db.runAsync(
        `INSERT INTO accommodations
          (owner_id, title, description, type, cep, address, city, state, latitude, longitude,
           price, rooms_available, max_guests, photo_uri)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [ids.owner ?? 0, a.title, a.description, a.type, a.cep, a.address, a.city, a.state,
          a.latitude, a.longitude, a.price, a.rooms, a.maxGuests, a.photo]
      );
      firstId ??= result.lastInsertRowId;
    }

    const checkIn = addDays(todayISO(), -40);
    const checkOut = addDays(todayISO(), -37);
    const nights = nightsBetween(checkIn, checkOut);
    const total = SEED_ACCOMMODATIONS[0].price * nights;
    await db.runAsync(
      `INSERT INTO reservations
        (user_id, accommodation_id, check_in, check_out, guests, nights, total, status,
         payment_method, card_last4, transaction_id, receipt_code, points_earned)
       VALUES (?, ?, ?, ?, 2, ?, ?, 'confirmada', 'Cartão de crédito', '1111', 'TX-SEED', 'HJ-SEED-0001', ?)`,
      [ids.guest ?? 0, firstId ?? 0, checkIn, checkOut, nights, total, Math.floor(total / 10)]
    );
  });
}
