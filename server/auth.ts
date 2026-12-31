import { createHmac, randomBytes, randomInt, scryptSync, timingSafeEqual } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import type { IncomingMessage } from 'node:http'
import { join } from 'node:path'
import type { GameDb } from './db'

export const SESSION_COOKIE = 'gc_session'
const SESSION_TTL_MS = 30 * 24 * 3600 * 1000
const PREFIXES = ['MAY', 'MOCHI', 'SAO', 'DAU', 'HOA', 'KEM'] as const

export function loadSecret(dataDir?: string): string {
  const fromEnv = process.env.AUTH_SECRET?.trim()
  if (fromEnv && fromEnv.length >= 16) return fromEnv
  if (!dataDir || dataDir === ':memory:') return randomBytes(32).toString('hex')
  const file = join(dataDir, '.secret')
  if (existsSync(file)) {
    const saved = readFileSync(file, 'utf8').trim()
    if (saved.length >= 16) return saved
  }
  mkdirSync(dataDir, { recursive: true })
  const fresh = randomBytes(32).toString('hex')
  writeFileSync(file, fresh, { mode: 0o600 })
  return fresh
}

export function normalizeHandle(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const clean = raw.trim().toLowerCase()
  if (!/^[a-z0-9._-]{3,24}$/.test(clean)) return null
  return clean
}

export function validPassword(raw: unknown): raw is string {
  return typeof raw === 'string' && raw.length >= 4 && raw.length <= 64
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex')
  const derived = scryptSync(password, salt, 32).toString('hex')
  return `${salt}:${derived}`
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':')
  if (!salt || !hash) return false
  try {
    const derived = scryptSync(password, salt, 32)
    const expected = Buffer.from(hash, 'hex')
    return derived.length === expected.length && timingSafeEqual(derived, expected)
  } catch {
    return false
  }
}

export function generateHouseCode(db: GameDb): string {
  for (let i = 0; i < 40; i++) {
    const code = `${PREFIXES[randomInt(PREFIXES.length)]}-${randomInt(1000, 10000)}`
    if (!db.hasHouseCode(code)) return code
  }
  return `MAY-${randomBytes(3).toString('hex').toUpperCase()}`
}

export function signSession(playerId: string, secret: string, now = Date.now()): string {
  const payload = Buffer.from(JSON.stringify({ pid: playerId, exp: now + SESSION_TTL_MS })).toString('base64url')
  const sig = createHmac('sha256', secret).update(payload).digest('base64url')
  return `${payload}.${sig}`
}

export function verifySession(token: string, secret: string, now = Date.now()): string | null {
  const dot = token.indexOf('.')
  if (dot <= 0) return null
  const payload = token.slice(0, dot), sig = token.slice(dot + 1)
  const expected = createHmac('sha256', secret).update(payload).digest('base64url')
  const a = Buffer.from(sig), b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { pid?: string; exp?: number }
    if (typeof data.pid === 'string' && typeof data.exp === 'number' && data.exp > now) return data.pid
  } catch { /* token lỗi */ }
  return null
}

export function readCookie(req: IncomingMessage, name: string): string | null {
  const raw = req.headers.cookie
  if (!raw) return null
  for (const part of raw.split(';')) {
    const eq = part.indexOf('=')
    if (eq < 0) continue
    if (part.slice(0, eq).trim() === name) return decodeURIComponent(part.slice(eq + 1).trim())
  }
  return null
}

export function sessionCookieHeader(req: IncomingMessage, token: string | null): string {
  const secure = req.headers['x-forwarded-proto'] === 'https' || Boolean((req.socket as { encrypted?: boolean }).encrypted)
  const base = `${SESSION_COOKIE}=${token ? encodeURIComponent(token) : ''}; Path=/; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`
  return token ? `${base}; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}` : `${base}; Max-Age=0`
}
