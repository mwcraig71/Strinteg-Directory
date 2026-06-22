import { pgTable, serial, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const appCategoryEnum = pgEnum("app_category", [
  "general",
  "bridge_inspection",
  "load_rating",
  "proposal_development",
  "bridge_design",
  "general_structural",
]);

export const appTypeEnum = pgEnum("app_type", ["web", "executable"]);

export const appsTable = pgTable("apps", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  category: appCategoryEnum("category").notNull(),
  appType: appTypeEnum("app_type").notNull(),
  url: text("url"),
  downloadUrl: text("download_url"),
  version: text("version"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertAppSchema = createInsertSchema(appsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateAppSchema = insertAppSchema.partial();

export type InsertApp = z.infer<typeof insertAppSchema>;
export type UpdateApp = z.infer<typeof updateAppSchema>;
export type App = typeof appsTable.$inferSelect;
