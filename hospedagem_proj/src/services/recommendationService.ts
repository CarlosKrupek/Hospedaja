import { getDb } from '../database/db';
import { searchAccommodations } from '../database/repositories/accommodationRepository';
import type { AccommodationListItem, AccommodationType } from '../types';

interface HistoryRow {
  id: number;
  type: AccommodationType;
  price: number;
}

// RF8 - recomendação com base no perfil (histórico de reservas do usuário)
export async function getRecommendations(userId: number, limit = 5): Promise<AccommodationListItem[]> {
  const db = await getDb();
  const [history, all] = await Promise.all([
    db.getAllAsync<HistoryRow>(
      `SELECT a.id, a.type, a.price FROM reservations r
       JOIN accommodations a ON a.id = r.accommodation_id
       WHERE r.user_id = ? AND r.status = 'confirmada'`,
      [userId]
    ),
    searchAccommodations(''),
  ]);

  // Sem histórico: mostra as mais bem avaliadas
  if (history.length === 0) {
    return all.slice(0, limit).map((a) => ({ ...a, reason: 'Mais bem avaliada' }));
  }

  const typeCount: Partial<Record<AccommodationType, number>> = {};
  let priceSum = 0;
  history.forEach((h) => {
    typeCount[h.type] = (typeCount[h.type] ?? 0) + 1;
    priceSum += h.price;
  });
  const favoriteType = history
    .map((h) => h.type)
    .sort((a, b) => (typeCount[b] ?? 0) - (typeCount[a] ?? 0))[0];
  const averagePrice = priceSum / history.length;
  const visited = new Set(history.map((h) => h.id));

  return all
    .map((a): AccommodationListItem => {
      let score = a.rating;
      let reason = 'Bem avaliada';
      if (Math.abs(a.price - averagePrice) <= averagePrice * 0.3) {
        score += 1.5;
        reason = 'Dentro do seu orçamento';
      }
      if (a.type === favoriteType) {
        score += 2;
        reason = `Você costuma escolher ${favoriteType}`;
      }
      if (visited.has(a.id)) score -= 2; 
      return { ...a, score, reason };
    })
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
    .slice(0, limit);
}
