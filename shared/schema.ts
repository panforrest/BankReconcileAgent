import { sql } from "drizzle-orm";
import { pgTable, text, varchar, decimal, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const transactions = pgTable("transactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  transactionDate: timestamp("transaction_date").notNull(),
  description: text("description").notNull(),
  amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
  bank: text("bank").notNull(),
  originalData: jsonb("original_data"),
  matchGroup: text("match_group"),
  isMatched: text("is_matched").default('false'),
  createdAt: timestamp("created_at").default(sql`now()`),
});

export const reconciliationSessions = pgTable("reconciliation_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  totalTransactions: text("total_transactions").notNull(),
  matchedTransactions: text("matched_transactions").notNull(),
  unmatchedTransactions: text("unmatched_transactions").notNull(),
  bankCount: text("bank_count").notNull(),
  createdAt: timestamp("created_at").default(sql`now()`),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertTransactionSchema = createInsertSchema(transactions).omit({
  id: true,
  createdAt: true,
});

export const insertReconciliationSessionSchema = createInsertSchema(reconciliationSessions).omit({
  id: true,
  createdAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type Transaction = typeof transactions.$inferSelect;
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type ReconciliationSession = typeof reconciliationSessions.$inferSelect;
export type InsertReconciliationSession = z.infer<typeof insertReconciliationSessionSchema>;

// API response types
export const StandardizedTransaction = z.object({
  transactionDate: z.string(),
  description: z.string(),
  amount: z.number(),
});

export type StandardizedTransactionType = z.infer<typeof StandardizedTransaction>;

export const ReconciliationResult = z.object({
  summary: z.object({
    totalTransactions: z.number(),
    matchedTransactions: z.number(),
    unmatchedTransactions: z.number(),
    bankCount: z.number(),
  }),
  transactions: z.array(z.object({
    id: z.string(),
    transactionDate: z.string(),
    description: z.string(),
    amount: z.string(),
    bank: z.string(),
    matchGroup: z.string().nullable(),
    isMatched: z.boolean(),
  })),
});

export type ReconciliationResultType = z.infer<typeof ReconciliationResult>;
