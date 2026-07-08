import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, boolean } from "drizzle-orm/mysql-core";
import { relations } from "drizzle-orm";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// Franquias (Tenants)
export const franchises = mysqlTable("franchises", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  cnpj: varchar("cnpj", { length: 18 }).notNull().unique(),
  phone: varchar("phone", { length: 20 }).notNull(),
  email: varchar("email", { length: 320 }).notNull().unique(),
  passwordHash: text("passwordHash").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Franchise = typeof franchises.$inferSelect;
export type InsertFranchise = typeof franchises.$inferInsert;

// Listas de Leads (Kanban Columns)
export const lists = mysqlTable("lists", {
  id: int("id").autoincrement().primaryKey(),
  franchiseId: int("franchiseId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  order: int("order").notNull(),
  isDefault: boolean("isDefault").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type List = typeof lists.$inferSelect;
export type InsertList = typeof lists.$inferInsert;

// Leads
export const leads = mysqlTable("leads", {
  id: int("id").autoincrement().primaryKey(),
  franchiseId: int("franchiseId").notNull(),
  listId: int("listId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  phone: varchar("phone", { length: 20 }),
  email: varchar("email", { length: 320 }),
  childName: varchar("childName", { length: 255 }),
  childAge: int("childAge"),
  createdByAccessId: int("createdByAccessId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Lead = typeof leads.$inferSelect;
export type InsertLead = typeof leads.$inferInsert;

// Observações de Leads
export const observations = mysqlTable("observations", {
  id: int("id").autoincrement().primaryKey(),
  leadId: int("leadId").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Observation = typeof observations.$inferSelect;
export type InsertObservation = typeof observations.$inferInsert;

// Relations
export const franchisesRelations = relations(franchises, ({ many }) => ({
  lists: many(lists),
  leads: many(leads),
}));

export const listsRelations = relations(lists, ({ one, many }) => ({
  franchise: one(franchises, {
    fields: [lists.franchiseId],
    references: [franchises.id],
  }),
  leads: many(leads),
}));

export const leadsRelations = relations(leads, ({ one, many }) => ({
  franchise: one(franchises, {
    fields: [leads.franchiseId],
    references: [franchises.id],
  }),
  list: one(lists, {
    fields: [leads.listId],
    references: [lists.id],
  }),
  observations: many(observations),
}));

export const observationsRelations = relations(observations, ({ one }) => ({
  lead: one(leads, {
    fields: [observations.leadId],
    references: [leads.id],
  }),
}));


// Histórico de Movimentação de Leads
export const leadHistory = mysqlTable("leadHistory", {
  id: int("id").autoincrement().primaryKey(),
  leadId: int("leadId").notNull(),
  franchiseId: int("franchiseId").notNull(),
  fromListId: int("fromListId"),
  toListId: int("toListId").notNull(),
  action: varchar("action", { length: 50 }).notNull(), // "created", "moved", "updated"
  changedFields: text("changedFields"), // JSON string of changed fields
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type LeadHistory = typeof leadHistory.$inferSelect;
export type InsertLeadHistory = typeof leadHistory.$inferInsert;

export const leadHistoryRelations = relations(leadHistory, ({ one }) => ({
  lead: one(leads, {
    fields: [leadHistory.leadId],
    references: [leads.id],
  }),
  franchise: one(franchises, {
    fields: [leadHistory.franchiseId],
    references: [franchises.id],
  }),
}));


// Acessos de Franquia (Franchise Access Management)
export const franchiseAccesses = mysqlTable("franchiseAccesses", {
  id: int("id").autoincrement().primaryKey(),
  franchiseId: int("franchiseId").notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  role: mysqlEnum("role", ["admin", "vendedor"]).notNull(),
  vendorName: varchar("vendorName", { length: 255 }),
  passwordHash: text("passwordHash"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type FranchiseAccess = typeof franchiseAccesses.$inferSelect;
export type InsertFranchiseAccess = typeof franchiseAccesses.$inferInsert;

export const franchiseAccessesRelations = relations(franchiseAccesses, ({ one, many }) => ({
  franchise: one(franchises, {
    fields: [franchiseAccesses.franchiseId],
    references: [franchises.id],
  }),
  auditLogs: many(accessAuditLog),
}));

// Auditoria de Login
export const accessAuditLog = mysqlTable("accessAuditLog", {
  id: int("id").autoincrement().primaryKey(),
  accessId: int("accessId").notNull(),
  franchiseId: int("franchiseId").notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  role: mysqlEnum("role", ["admin", "vendedor"]).notNull(),
  action: varchar("action", { length: 50 }).notNull(),
  ipAddress: varchar("ipAddress", { length: 45 }),
  userAgent: text("userAgent"),
  status: varchar("status", { length: 20 }).notNull(),
  reason: text("reason"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AccessAuditLog = typeof accessAuditLog.$inferSelect;
export type InsertAccessAuditLog = typeof accessAuditLog.$inferInsert;

export const accessAuditLogRelations = relations(accessAuditLog, ({ one }) => ({
  access: one(franchiseAccesses, {
    fields: [accessAuditLog.accessId],
    references: [franchiseAccesses.id],
  }),
  franchise: one(franchises, {
    fields: [accessAuditLog.franchiseId],
    references: [franchises.id],
  }),
}));


// Metas de Vendedores
export const vendorGoals = mysqlTable("vendorGoals", {
  id: int("id").autoincrement().primaryKey(),
  franchiseId: int("franchiseId").notNull(),
  accessId: int("accessId").notNull(),
  month: int("month").notNull(), // 1-12
  year: int("year").notNull(),
  targetLeads: int("targetLeads").notNull().default(0),
  targetConversions: int("targetConversions").notNull().default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type VendorGoal = typeof vendorGoals.$inferSelect;
export type InsertVendorGoal = typeof vendorGoals.$inferInsert;

export const vendorGoalsRelations = relations(vendorGoals, ({ one }) => ({
  franchise: one(franchises, {
    fields: [vendorGoals.franchiseId],
    references: [franchises.id],
  }),
  access: one(franchiseAccesses, {
    fields: [vendorGoals.accessId],
    references: [franchiseAccesses.id],
  }),
}));
