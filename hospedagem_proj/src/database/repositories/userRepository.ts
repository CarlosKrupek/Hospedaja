import { getDb } from '../db';
import { hashPassword } from '../../utils/security';
import type { NewUser, User, UserRow } from '../../types';

// Nunca devolve o hash da senha para as telas
function sanitize(row: UserRow | null): User | null {
  if (!row) return null;
  const { password_hash: _ignored, ...user } = row;
  return user;
}

export async function findUserById(id: number): Promise<User | null> {
  const db = await getDb();
  return sanitize(await db.getFirstAsync<UserRow>('SELECT * FROM users WHERE id = ?', [id]));
}

export async function createUser({ name, email, password, role }: NewUser): Promise<User> {
  const db = await getDb();
  if (role !== 'guest' && role !== 'owner') throw new Error('Perfil de usuário inválido.');

  const exists = await db.getFirstAsync<{ id: number }>('SELECT id FROM users WHERE email = ?', [email]);
  if (exists) throw new Error('Já existe uma conta com este e-mail.');

  const hash = await hashPassword(password);
  const result = await db.runAsync(
    'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
    [name.trim(), email, hash, role]
  );
  const user = await findUserById(result.lastInsertRowId);
  if (!user) throw new Error('Não foi possível criar a conta.');
  return user;
}

export async function authenticate(email: string, password: string): Promise<User> {
  const db = await getDb();
  const row = await db.getFirstAsync<UserRow>('SELECT * FROM users WHERE email = ?', [email]);
  const hash = await hashPassword(password);
  const user = row && row.password_hash === hash ? sanitize(row) : null;
  if (!user) throw new Error('E-mail ou senha incorretos.');
  return user;
}
