import { pgTable, text, serial, integer, boolean, timestamp, jsonb, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  email: text("email").notNull(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  email: true,
  password: true,
});

export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  amount: real("amount").notNull(),
  category: text("category").notNull(),
  subcategory: text("subcategory").notNull(),
  description: text("description"),
  type: text("type").notNull().default("debit"),
  transactionDate: timestamp("transaction_date").notNull().defaultNow(),
  petReaction: text("pet_reaction"),
  isNeed: boolean("is_need"),
});

export const insertTransactionSchema = createInsertSchema(transactions).pick({
  amount: true,
  category: true,
  subcategory: true,
  description: true,
  type: true,
  isNeed: true,
  petReaction: true,
});

export const budgets = pgTable("budgets", {
  id: serial("id").primaryKey(),
  weeklyBudget: real("weekly_budget").notNull(),
  weeklySavingsGoal: real("weekly_savings_goal").notNull(),
  currentSavings: real("current_savings").notNull().default(0),
  totalSpent: real("total_spent").notNull().default(0),
  emergencyBuffer: real("emergency_buffer").notNull(),
  startDate: timestamp("start_date").notNull().defaultNow(),
  categoryLimits: jsonb("category_limits").notNull()
});

export const insertBudgetSchema = createInsertSchema(budgets).pick({
  weeklyBudget: true,
  weeklySavingsGoal: true,
  emergencyBuffer: true,
  categoryLimits: true,
});

export const pets = pgTable("pets", {
  id: serial("id").primaryKey(),
  happiness: integer("happiness").notNull().default(50),
  energy: integer("energy").notNull().default(50),
  health: integer("health").notNull().default(50),
  mood: text("mood").notNull().default("😊"),
  lastUpdated: timestamp("last_updated").notNull().defaultNow()
});

export const insertPetSchema = createInsertSchema(pets).pick({
  happiness: true,
  energy: true,
  health: true,
  mood: true,
});

export const updatePetSchema = createInsertSchema(pets).pick({
  happiness: true,
  energy: true,
  health: true,
  mood: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type Transaction = typeof transactions.$inferSelect;

export type InsertBudget = z.infer<typeof insertBudgetSchema>;
export type Budget = typeof budgets.$inferSelect;

export type InsertPet = z.infer<typeof insertPetSchema>;
export type UpdatePet = z.infer<typeof updatePetSchema>;
export type Pet = typeof pets.$inferSelect;
