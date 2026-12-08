import type { SQLiteDatabase } from 'expo-sqlite';
import { getDb } from '../db';
import { generateCode } from '../../utils/security';
import { nightsBetween, todayISO } from '../../utils/dates';
import { discountFor, pointsFor } from '../../utils/loyalty';
import type { Accommodation, PaymentResult, PriceSummary, Reservation, StayData } from '../../types';

const BASE_SELECT = `
  SELECT r.*, a.title AS accommodation_title, a.city, a.state, a.photo_uri,
    a.price AS nightly_price, a.address,
    (SELECT COUNT(*) FROM reviews rv WHERE rv.reservation_id = r.id) AS reviewed
  FROM reservations r
  JOIN accommodations a ON a.id = r.accommodation_id`;

async function countOverlaps(
  db: SQLiteDatabase,
  accommodationId: number,
  checkIn: string,
  checkOut: string,
  ignoreId = 0
): Promise<number> {
  const row = await db.getFirstAsync<{ total: number }>(
    `SELECT COUNT(*) AS total FROM reservations
     WHERE accommodation_id = ? AND status = 'confirmada' AND id <> ?
       AND check_in < ? AND check_out > ?`,
    [accommodationId, ignoreId, checkOut, checkIn]
  );
  return row?.total ?? 0;
}

export async function checkAvailability(
  accommodation: Accommodation,
  checkIn: string,
  checkOut: string,
  ignoreId?: number
): Promise<boolean> {
  const db = await getDb();
  const overlaps = await countOverlaps(db, accommodation.id, checkIn, checkOut, ignoreId);
  return overlaps < accommodation.rooms_available;
}

export function calculateTotal(price: number, nights: number, points: number): PriceSummary {
  const subtotal = price * nights;
  const discountRate = discountFor(points);
  const discount = Math.round(subtotal * discountRate * 100) / 100;
  return { subtotal, discount, discountRate, total: Math.round((subtotal - discount) * 100) / 100 };
}

// RF3 - reserva online (+ RF10 pontos de fidelidade)
export async function createReservation(
  data: StayData & { payment: PaymentResult }
): Promise<number> {
  const { user, accommodation, checkIn, checkOut, guests, payment } = data;
  const db = await getDb();
  const nights = nightsBetween(checkIn, checkOut);
  const { total } = calculateTotal(accommodation.price, nights, user.points);
  const earned = pointsFor(total);
  let reservationId = 0;

  await db.withTransactionAsync(async () => {
    const overlaps = await countOverlaps(db, accommodation.id, checkIn, checkOut);
    if (overlaps >= accommodation.rooms_available) {
      throw new Error('Não há mais vagas para as datas escolhidas.');
    }
    const result = await db.runAsync(
      `INSERT INTO reservations
        (user_id, accommodation_id, check_in, check_out, guests, nights, total,
         payment_method, card_last4, transaction_id, receipt_code, points_earned)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [user.id, accommodation.id, checkIn, checkOut, guests, nights, total,
        payment.method, payment.last4, payment.transactionId, generateCode('HJ'), earned]
    );
    reservationId = result.lastInsertRowId;
    await db.runAsync('UPDATE users SET points = points + ? WHERE id = ?', [earned, user.id]);
  });

  return reservationId;
}

// RF4 - alterar reserva
export async function updateReservation(data: StayData & { reservationId: number }): Promise<void> {
  const { reservationId, user, accommodation, checkIn, checkOut, guests } = data;
  const db = await getDb();
  const current = await getReservation(reservationId);
  if (!current || current.user_id !== user.id) throw new Error('Reserva não encontrada.');
  if (current.status !== 'confirmada' || current.check_in <= todayISO()) {
    throw new Error('Esta reserva não pode mais ser alterada.');
  }

  const nights = nightsBetween(checkIn, checkOut);
  const { total } = calculateTotal(accommodation.price, nights, user.points);
  const earned = pointsFor(total);

  await db.withTransactionAsync(async () => {
    const overlaps = await countOverlaps(db, accommodation.id, checkIn, checkOut, reservationId);
    if (overlaps >= accommodation.rooms_available) {
      throw new Error('Não há vagas para as novas datas.');
    }
    await db.runAsync(
      `UPDATE reservations SET check_in = ?, check_out = ?, guests = ?, nights = ?, total = ?,
        points_earned = ? WHERE id = ?`,
      [checkIn, checkOut, guests, nights, total, earned, reservationId]
    );
    await db.runAsync('UPDATE users SET points = MAX(points + ?, 0) WHERE id = ?', [
      earned - current.points_earned,
      user.id,
    ]);
  });
}

// RF4 - cancelar reserva (estorna os pontos)
export async function cancelReservation(reservationId: number, userId: number): Promise<void> {
  const db = await getDb();
  const current = await getReservation(reservationId);
  if (!current || current.user_id !== userId) throw new Error('Reserva não encontrada.');
  if (current.status !== 'confirmada') throw new Error('Esta reserva já foi cancelada.');
  if (current.check_in <= todayISO()) throw new Error('Só é possível cancelar antes do check-in.');

  await db.withTransactionAsync(async () => {
    await db.runAsync("UPDATE reservations SET status = 'cancelada' WHERE id = ?", [reservationId]);
    await db.runAsync('UPDATE users SET points = MAX(points - ?, 0) WHERE id = ?', [
      current.points_earned,
      userId,
    ]);
  });
}

export async function getReservation(id: number): Promise<Reservation | null> {
  const db = await getDb();
  return db.getFirstAsync<Reservation>(`${BASE_SELECT} WHERE r.id = ?`, [id]);
}

export async function listByUser(userId: number): Promise<Reservation[]> {
  const db = await getDb();
  return db.getAllAsync<Reservation>(
    `${BASE_SELECT} WHERE r.user_id = ? ORDER BY r.check_in DESC`,
    [userId]
  );
}
