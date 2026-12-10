import { sql } from 'drizzle-orm';
import { integer, sqliteTable, text, primaryKey } from 'drizzle-orm/sqlite-core';

export const iskGoals = sqliteTable('isk_goals', {
  owner: text('owner').primaryKey(),
  payload: text('payload').notNull(),
  revision: integer('revision').notNull().default(0),
});

export const eveSessions = sqliteTable('eve_sessions', {
  id: text('id').primaryKey(),
  payload: text('payload').notNull(),
  expiresAt: integer('expires_at').notNull(),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const characterOmega = sqliteTable('character_omega', {
  characterId: text('character_id').primaryKey(),
  expiresOn: text('expires_on').notNull(),
});

export const characterFits = sqliteTable('character_fits', {
  characterId: text('character_id').notNull(),
  id: text('id').notNull(),
  name: text('name').notNull(),
  payload: text('payload').notNull(),
}, table => [primaryKey({columns: [table.characterId, table.id]})]);
