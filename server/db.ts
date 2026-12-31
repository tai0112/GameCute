import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

export interface PlayerRow {
  id: string
  handle: string
  house_code: string
  pass_hash: string
  princess_name: string
  stars: number
  hearts: number
  created_at: number
  last_seen_at: number
}

export interface SaveRow {
  player_id: string
  revision: number
  save_version: number
  save_json: string
  room_decors_json: string
  care_json: string
  updated_at: number
}

export interface PhotoRow {
  id: string
  player_id: string
  mime: string
  size: number
  file_path: string
  created_at: number
}

export type PutSaveResult =
  | { ok: true; revision: number; updatedAt: number }
  | { ok: false; conflict: true; current: SaveRow }

export class GameDb {
  readonly sql: DatabaseSync

  constructor(dbPath: string) {
    if (dbPath !== ':memory:') mkdirSync(dirname(dbPath), { recursive: true })
    this.sql = new DatabaseSync(dbPath)
    if (dbPath !== ':memory:') this.sql.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL;')
    this.sql.exec('PRAGMA foreign_keys = ON;')
    this.migrate()
  }

  private migrate() {
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS players (
        id TEXT PRIMARY KEY,
        handle TEXT NOT NULL UNIQUE,
        house_code TEXT NOT NULL UNIQUE,
        pass_hash TEXT NOT NULL,
        princess_name TEXT NOT NULL DEFAULT 'Mây',
        stars INTEGER NOT NULL DEFAULT 0,
        hearts INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL,
        last_seen_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS player_saves (
        player_id TEXT PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE,
        revision INTEGER NOT NULL DEFAULT 1,
        save_version INTEGER NOT NULL,
        save_json TEXT NOT NULL,
        room_decors_json TEXT NOT NULL DEFAULT '{}',
        care_json TEXT NOT NULL DEFAULT 'null',
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS album_photos (
        id TEXT NOT NULL,
        player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
        mime TEXT NOT NULL,
        size INTEGER NOT NULL,
        file_path TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        PRIMARY KEY (player_id, id)
      );

      CREATE INDEX IF NOT EXISTS idx_players_stars ON players(stars DESC, hearts DESC);
    `)
  }

  createPlayer(p: Pick<PlayerRow, 'id' | 'handle' | 'house_code' | 'pass_hash' | 'princess_name'>, now = Date.now()): PlayerRow {
    const stmt = this.sql.prepare(`
      INSERT INTO players (id, handle, house_code, pass_hash, princess_name, stars, hearts, created_at, last_seen_at)
      VALUES (?, ?, ?, ?, ?, 0, 0, ?, ?)
    `)
    stmt.run(p.id, p.handle, p.house_code, p.pass_hash, p.princess_name, now, now)
    return { ...p, stars: 0, hearts: 0, created_at: now, last_seen_at: now }
  }

  findByHandle(handle: string): PlayerRow | null {
    const row = this.sql.prepare('SELECT * FROM players WHERE handle = ?').get(handle)
    return (row as unknown as PlayerRow | undefined) ?? null
  }

  findById(id: string): PlayerRow | null {
    const row = this.sql.prepare('SELECT * FROM players WHERE id = ?').get(id)
    return (row as unknown as PlayerRow | undefined) ?? null
  }

  hasHouseCode(code: string): boolean {
    return !!this.sql.prepare('SELECT 1 FROM players WHERE house_code = ?').get(code)
  }

  touchPlayer(id: string, fields: { princess_name?: string; stars?: number; hearts?: number; last_seen_at?: number }) {
    const now = fields.last_seen_at ?? Date.now()
    this.sql.prepare(`
      UPDATE players
      SET princess_name = COALESCE(?, princess_name),
          stars = COALESCE(?, stars),
          hearts = COALESCE(?, hearts),
          last_seen_at = ?
      WHERE id = ?
    `).run(fields.princess_name ?? null, fields.stars ?? null, fields.hearts ?? null, now, id)
  }

  getSave(playerId: string): SaveRow | null {
    const row = this.sql.prepare('SELECT * FROM player_saves WHERE player_id = ?').get(playerId)
    return (row as unknown as SaveRow | undefined) ?? null
  }

  putSave(
    playerId: string,
    payload: { saveVersion: number; saveJson: string; roomDecorsJson: string; careJson: string; princessName: string; stars: number; hearts: number },
    opts: { expectedRevision?: number; force?: boolean; now?: number } = {},
  ): PutSaveResult {
    const now = opts.now ?? Date.now()
    const current = this.getSave(playerId)
    if (current && !opts.force && opts.expectedRevision !== undefined && current.revision !== opts.expectedRevision) {
      return { ok: false, conflict: true, current }
    }
    const nextRev = current ? current.revision + 1 : 1
    if (current) {
      this.sql.prepare(`
        UPDATE player_saves
        SET revision = ?, save_version = ?, save_json = ?, room_decors_json = ?, care_json = ?, updated_at = ?
        WHERE player_id = ?
      `).run(nextRev, payload.saveVersion, payload.saveJson, payload.roomDecorsJson, payload.careJson, now, playerId)
    } else {
      this.sql.prepare(`
        INSERT INTO player_saves (player_id, revision, save_version, save_json, room_decors_json, care_json, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(playerId, nextRev, payload.saveVersion, payload.saveJson, payload.roomDecorsJson, payload.careJson, now)
    }
    this.touchPlayer(playerId, { princess_name: payload.princessName, stars: payload.stars, hearts: payload.hearts, last_seen_at: now })
    return { ok: true, revision: nextRev, updatedAt: now }
  }

  putPhoto(p: PhotoRow) {
    this.sql.prepare(`
      INSERT INTO album_photos (id, player_id, mime, size, file_path, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(player_id, id) DO UPDATE SET mime = excluded.mime, size = excluded.size, file_path = excluded.file_path, created_at = excluded.created_at
    `).run(p.id, p.player_id, p.mime, p.size, p.file_path, p.created_at)
  }

  getPhoto(playerId: string, photoId: string): PhotoRow | null {
    const row = this.sql.prepare('SELECT * FROM album_photos WHERE player_id = ? AND id = ?').get(playerId, photoId)
    return (row as unknown as PhotoRow | undefined) ?? null
  }

  listPhotos(playerId: string): PhotoRow[] {
    return this.sql.prepare('SELECT * FROM album_photos WHERE player_id = ? ORDER BY created_at DESC').all(playerId) as unknown as PhotoRow[]
  }

  deletePhoto(playerId: string, photoId: string): PhotoRow | null {
    const row = this.getPhoto(playerId, photoId)
    if (!row) return null
    this.sql.prepare('DELETE FROM album_photos WHERE player_id = ? AND id = ?').run(playerId, photoId)
    return row
  }

  close() {
    this.sql.close()
  }
}
