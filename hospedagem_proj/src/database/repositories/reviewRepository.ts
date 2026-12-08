import { getDb } from '../db';
import { todayISO } from '../../utils/dates';
import { getErrorMessage } from '../../utils/errors';
import type { Reservation, Review } from '../../types';

interface NewReview {
  userId: number;
  reservation: Reservation;
  rating: number;
  comment: string;
}

// RF9 - avaliar hospedagem (uma avaliação por estadia concluída)
export async function createReview({ userId, reservation, rating, comment }: NewReview): Promise<void> {
  if (reservation.user_id !== userId) throw new Error('Reserva inválida.');
  if (reservation.status !== 'confirmada' || reservation.check_out > todayISO()) {
    throw new Error('Só é possível avaliar estadias já concluídas.');
  }
  const db = await getDb();
  try {
    await db.runAsync(
      'INSERT INTO reviews (user_id, accommodation_id, reservation_id, rating, comment) VALUES (?, ?, ?, ?, ?)',
      [userId, reservation.accommodation_id, reservation.id, rating, comment.trim() || null]
    );
  } catch (error) {
    if (getErrorMessage(error).includes('UNIQUE')) throw new Error('Você já avaliou esta estadia.');
    throw error;
  }
}

export async function listReviews(accommodationId: number): Promise<Review[]> {
  const db = await getDb();
  return db.getAllAsync<Review>(
    `SELECT rv.*, u.name AS user_name FROM reviews rv
     JOIN users u ON u.id = rv.user_id
     WHERE rv.accommodation_id = ? ORDER BY rv.created_at DESC LIMIT 20`,
    [accommodationId]
  );
}
