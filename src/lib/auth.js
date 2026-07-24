import crypto from "crypto";
import { promisify } from "util";
import { query } from "../db/pool.js";

const scrypt = promisify(crypto.scrypt);

export const ROLES = {
  ADMIN: "admin",
  PUBLISHER: "publisher",
};

export function mapUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    image: row.image || "",
    createdAt: row.created_at,
  };
}

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = await scrypt(password, salt, 64);
  return `${salt}:${derived.toString("hex")}`;
}

export async function verifyPassword(password, passwordHash) {
  const [salt, hash] = String(passwordHash).split(":");
  if (!salt || !hash) return false;
  const derived = await scrypt(password, salt, 64);
  const left = Buffer.from(hash, "hex");
  const right = Buffer.from(derived.toString("hex"), "hex");
  if (left.length !== right.length) return false;
  return crypto.timingSafeEqual(left, right);
}

export async function createSession(userId, days = 7) {
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  await query(
    `INSERT INTO sessions (user_id, token, expires_at) VALUES ($1, $2, $3)`,
    [userId, token, expiresAt]
  );
  return { token, expiresAt };
}

export async function getUserByToken(token) {
  if (!token) return null;
  const { rows } = await query(
    `SELECT u.id, u.name, u.email, u.role, u.image, u.created_at
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token = $1 AND s.expires_at > NOW()`,
    [token]
  );
  return rows[0] ? mapUser(rows[0]) : null;
}

export async function deleteSession(token) {
  if (!token) return;
  await query(`DELETE FROM sessions WHERE token = $1`, [token]);
}

export function getBearerToken(req) {
  const header = req.headers.authorization || "";
  if (header.startsWith("Bearer ")) return header.slice(7).trim();
  return null;
}
