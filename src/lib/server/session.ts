import { randomBytes, createHash } from 'node:crypto';
import type { RowDataPacket } from 'mysql2';
import client from '$database/db';

export const SESSION_DAYS = 30;

// what the rest of the app gets to know about the logged-in user (never the password hash)
export type SessionUser = {
  id: number;
  username: string;
  name: string;
  email: string;
  role: string;
};

// turns a token into the value stored in session.id
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export async function createSession(userId: number): Promise<string> {
  // 1. make a random token
  const token = randomBytes(32).toString('hex');
  // 2. hash it
  const hashedToken = hashToken(token);
  // 3. INSERT a row: id = hash, user_id = userId, expires_at = 30 days from now
  const sql =
    'INSERT INTO session (id,user_id,expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? DAY))';
  await client.query(sql, [hashedToken, userId, SESSION_DAYS]);
  // 4. return the token, not the hash
  return token;
}

// returns the user that owns this token, or null if the token is unknown,
// expired, or belongs to a deactivated user
export async function validateSession(token: string): Promise<SessionUser | null> {
  const sql = `
    SELECT user.id, user.username, user.name, user.email, user.role
    FROM session JOIN user ON user.id = session.user_id
    WHERE session.id = ?
      AND session.expires_at > NOW()
      AND user.role != 'inactive'`;
  const [rows] = await client.query<RowDataPacket[]>(sql, [hashToken(token)]);
  if (rows.length === 0) return null;
  return rows[0] as SessionUser;
}

// logs out this one browser by deleting its session row
export async function deleteSession(token: string): Promise<void> {
  await client.query('DELETE FROM session WHERE id = ?', [hashToken(token)]);
}
