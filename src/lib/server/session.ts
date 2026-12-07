import { randomBytes, createHash } from 'node:crypto';
import client from '$database/db';

export const SESSION_DAYS = 30;

// turns a token into the value stored in session.id
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export async function createSession(userId: number): Promise<string> {
  // 1. make a random token
const token = randomBytes(32).toString('hex')
  // 2. hash it
const hashedToken = hashToken(token);
  // 3. INSERT a row: id = hash, user_id = userId, expires_at = 30 days from now
const sql = 'INSERT INTO session (id,user_id,expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? DAY))';
await client.query(sql,[hashedToken, userId, SESSION_DAYS])

// 4. return the token, not the hash
return token;
}
