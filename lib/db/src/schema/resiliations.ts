import { pgTable, serial, text, date, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const resiliationsTable = pgTable("resiliations", {
  id: serial("id").primaryKey(),
  service: text("service").notNull(),
  fournisseur: text("fournisseur").notNull(),
  motif: text("motif"),
  statut: text("statut").notNull().default("en_attente"),
  dateResiliation: date("date_resiliation"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertResiliationSchema = createInsertSchema(resiliationsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertResiliation = z.infer<typeof insertResiliationSchema>;
export type Resiliation = typeof resiliationsTable.$inferSelect;
