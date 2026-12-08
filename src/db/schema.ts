import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull().default('Researcher'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const resources = pgTable('resources', {
  id: serial('id').primaryKey(),
  accessionCode: text('accession_code').notNull().unique(),
  title: text('title').notNull(),
  author: text('author').notNull(),
  publicationYear: integer('publication_year').notNull(),
  sdgNumber: integer('sdg_number').notNull(),
  sdgTarget: text('sdg_target').notNull(),
  resourceType: text('resource_type').notNull(),
  readMinutes: integer('read_minutes').notNull(),
  summary: text('summary').notNull(),
  keyTakeaway: text('key_takeaway').notNull(),
  sourceOrg: text('source_org').notNull(),
  imagePath: text('image_path'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const readingListEntries = pgTable(
  'reading_list_entries',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    resourceId: integer('resource_id')
      .references(() => resources.id, { onDelete: 'cascade' })
      .notNull(),
    status: text('status').notNull().default('to_read'),
    priority: text('priority').notNull().default('standard'),
    progressPercent: integer('progress_percent').notNull().default(0),
    notes: text('notes').notNull().default(''),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('reading_list_user_resource_idx').on(
      table.userId,
      table.resourceId
    ),
  ]
);

export const impactPledges = pgTable('impact_pledges', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  resourceId: integer('resource_id').references(() => resources.id, {
    onDelete: 'set null',
  }),
  sdgNumber: integer('sdg_number').notNull(),
  sdgTarget: text('sdg_target').notNull(),
  title: text('title').notNull(),
  actionCategory: text('action_category').notNull(),
  metricValue: integer('metric_value').notNull(),
  metricUnit: text('metric_unit').notNull(),
  annualCo2eKg: integer('annual_co2e_kg').notNull().default(0),
  status: text('status').notNull().default('planned'),
  isPublic: boolean('is_public').notNull().default(true),
  verifiedAt: timestamp('verified_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  readingListEntries: many(readingListEntries),
  impactPledges: many(impactPledges),
}));

export const resourcesRelations = relations(resources, ({ many }) => ({
  readingListEntries: many(readingListEntries),
  impactPledges: many(impactPledges),
}));

export const readingListEntriesRelations = relations(
  readingListEntries,
  ({ one }) => ({
    user: one(users, {
      fields: [readingListEntries.userId],
      references: [users.id],
    }),
    resource: one(resources, {
      fields: [readingListEntries.resourceId],
      references: [resources.id],
    }),
  })
);

export const impactPledgesRelations = relations(impactPledges, ({ one }) => ({
  user: one(users, {
    fields: [impactPledges.userId],
    references: [users.id],
  }),
  resource: one(resources, {
    fields: [impactPledges.resourceId],
    references: [resources.id],
  }),
}));
