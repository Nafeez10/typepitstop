import { desc, sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  numeric,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const races = pgTable(
  'races',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    roomCode: varchar('room_code', { length: 8 }).notNull(),
    mode: varchar('mode', { length: 16 }).notNull(),
    modeValue: integer('mode_value').notNull(),
    wordCount: integer('word_count').notNull(),
    status: varchar('status', { length: 16 }).notNull(),
    winnerPlayerKey: varchar('winner_player_key', { length: 64 }),
    winnerWpm: numeric('winner_wpm', { precision: 6, scale: 2 }),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
    endedAt: timestamp('ended_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('races_room_code_created_idx').on(table.roomCode, desc(table.createdAt))],
);

export const raceParticipants = pgTable(
  'race_participants',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    raceId: uuid('race_id')
      .notNull()
      .references(() => races.id, { onDelete: 'cascade' }),
    playerKey: varchar('player_key', { length: 64 }).notNull(),
    userId: uuid('user_id'),
    guestSessionId: uuid('guest_session_id'),
    displayName: varchar('display_name', { length: 32 }).notNull(),
    finalWpm: numeric('final_wpm', { precision: 6, scale: 2 }).notNull(),
    rawWpm: numeric('raw_wpm', { precision: 6, scale: 2 }).notNull(),
    accuracy: numeric('accuracy', { precision: 5, scale: 2 }).notNull(),
    rank: integer('rank').notNull(),
    progressPct: numeric('progress_pct', { precision: 5, scale: 2 }).notNull(),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
  },
  (table) => [
    uniqueIndex('race_participants_race_player_uidx').on(table.raceId, table.playerKey),
    check(
      'race_participants_identity_chk',
      sql`(${table.userId} IS NOT NULL) OR (${table.guestSessionId} IS NOT NULL)`,
    ),
  ],
);
