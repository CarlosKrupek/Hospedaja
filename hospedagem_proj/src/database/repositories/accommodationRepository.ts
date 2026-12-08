import { getDb } from '../db';
import { parseDecimal } from '../../utils/validators';
import type { Accommodation, AccommodationInput } from '../../types';

const SELECT_WITH_RATING = `
  SELECT a.*, u.name AS owner_name,
    ROUND(COALESCE((SELECT AVG(rating) FROM reviews WHERE accommodation_id = a.id), 0), 1) AS rating,
    (SELECT COUNT(*) FROM reviews WHERE accommodation_id = a.id) AS review_count
  FROM accommodations a
  JOIN users u ON u.id = a.owner_id`;

// RF2 - pesquisa por cidade, estado ou nome
export async function searchAccommodations(term = ''): Promise<Accommodation[]> {
  const db = await getDb();
  const like = `%${term.trim()}%`;
  return db.getAllAsync<Accommodation>(
    `${SELECT_WITH_RATING}
     WHERE a.active = 1 AND (a.city LIKE ? OR a.state LIKE ? OR a.title LIKE ?)
     ORDER BY rating DESC, a.price ASC`,
    [like, like, like]
  );
}

export async function getAccommodation(id: number): Promise<Accommodation | null> {
  const db = await getDb();
  return db.getFirstAsync<Accommodation>(`${SELECT_WITH_RATING} WHERE a.id = ?`, [id]);
}

export async function listByOwner(ownerId: number): Promise<Accommodation[]> {
  const db = await getDb();
  return db.getAllAsync<Accommodation>(
    `${SELECT_WITH_RATING} WHERE a.owner_id = ? ORDER BY a.created_at DESC`,
    [ownerId]
  );
}

function toParams(data: AccommodationInput): (string | number | null)[] {
  if (data.latitude == null || data.longitude == null) {
    throw new Error('Defina a localização da hospedagem.');
  }
  return [
    data.title.trim(),
    data.description.trim(),
    data.type,
    data.cep || null,
    data.address.trim(),
    data.city.trim(),
    data.state.trim().toUpperCase(),
    data.latitude,
    data.longitude,
    parseDecimal(data.price),
    Number(data.rooms_available),
    Number(data.max_guests),
    data.photo_uri,
  ];
}

// RF6 - proprietário cadastra hospedagem
export async function createAccommodation(ownerId: number, data: AccommodationInput): Promise<number> {
  const db = await getDb();
  const result = await db.runAsync(
    `INSERT INTO accommodations
      (title, description, type, cep, address, city, state, latitude, longitude,
       price, rooms_available, max_guests, photo_uri, owner_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [...toParams(data), ownerId]
  );
  return result.lastInsertRowId;
}

// RF7 - proprietário atualiza preço, disponibilidade e dados
export async function updateAccommodation(
  id: number,
  ownerId: number,
  data: AccommodationInput
): Promise<void> {
  const db = await getDb();
  const result = await db.runAsync(
    `UPDATE accommodations SET
      title = ?, description = ?, type = ?, cep = ?, address = ?, city = ?, state = ?,
      latitude = ?, longitude = ?, price = ?, rooms_available = ?, max_guests = ?, photo_uri = ?
     WHERE id = ? AND owner_id = ?`,
    [...toParams(data), id, ownerId]
  );
  if (result.changes === 0) throw new Error('Hospedagem não encontrada ou sem permissão.');
}

export async function setActive(id: number, ownerId: number, active: boolean): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE accommodations SET active = ? WHERE id = ? AND owner_id = ?', [
    active ? 1 : 0,
    id,
    ownerId,
  ]);
}
