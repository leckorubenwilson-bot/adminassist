import { pgTable, serial, text, numeric, date, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const remboursementsTable = pgTable("remboursements", {
  id: serial("id").primaryKey(),
  objet: text("objet").notNull(),
  montant: numeric("montant", { precision: 10, scale: 2 }).notNull(),
  devise: text("devise").notNull().default("EUR"),
  destinataire: text("destinataire").notNull(),
  motif: text("motif"),
  statut: text("statut").notNull().default("en_attente"),
  dateAchat: date("date_achat"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertRemboursementSchema = createInsertSchema(remboursementsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertRemboursement = z.infer<typeof insertRemboursementSchema>;
export type Remboursement = typeof remboursementsTable.$inferSelect;
