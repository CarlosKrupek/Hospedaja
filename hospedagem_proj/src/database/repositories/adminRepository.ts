import { getDb } from '../db';
import type { CityStat, Indicators, Role } from '../../types';

interface ReservationStats {
  total: number;
  cancelled: number;
  revenue: number;
}

// RF12 - indicadores do negócio
export async function getIndicators(): Promise<Indicators> {
  const db = await getDb();

  const [users, accommodations, reservations, reviews, topCities] = await Promise.all([
    db.getAllAsync<{ role: Role; total: number }>('SELECT role, COUNT(*) AS total FROM users GROUP BY role'),
    db.getFirstAsync<{ total: number; active: number }>(
      'SELECT COUNT(*) AS total, COALESCE(SUM(active), 0) AS active FROM accommodations'
    ),
    db.getFirstAsync<ReservationStats>(`
      SELECT COUNT(*) AS total,
        COALESCE(SUM(CASE WHEN status = 'cancelada' THEN 1 ELSE 0 END), 0) AS cancelled,
        COALESCE(SUM(CASE WHEN status = 'confirmada' THEN total ELSE 0 END), 0) AS revenue
      FROM reservations`),
    db.getFirstAsync<{ average: number; total: number }>(
      'SELECT ROUND(COALESCE(AVG(rating), 0), 1) AS average, COUNT(*) AS total FROM reviews'
    ),
    db.getAllAsync<CityStat>(`
      SELECT a.city, a.state, COUNT(*) AS total
      FROM reservations r JOIN accommodations a ON a.id = r.accommodation_id
      WHERE r.status = 'confirmada'
      GROUP BY a.city, a.state ORDER BY total DESC LIMIT 5`),
  ]);

  const byRole = (role: Role) => users.find((u) => u.role === role)?.total ?? 0;
  const res = reservations ?? { total: 0, cancelled: 0, revenue: 0 };
  const confirmed = res.total - res.cancelled;

  return {
    guests: byRole('guest'),
    owners: byRole('owner'),
    accommodations: accommodations?.total ?? 0,
    activeAccommodations: accommodations?.active ?? 0,
    reservations: res.total,
    cancelled: res.cancelled,
    cancelRate: res.total ? res.cancelled / res.total : 0,
    revenue: res.revenue,
    averageTicket: confirmed ? res.revenue / confirmed : 0,
    averageRating: reviews?.average ?? 0,
    reviews: reviews?.total ?? 0,
    topCities,
  };
}
