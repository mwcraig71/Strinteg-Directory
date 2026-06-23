import { pgTable, serial, text, timestamp, pgEnum, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { categoriesTable, subcategoriesTable } from "./categories";

export const appTypeEnum = pgEnum("app_type", ["web", "executable"]);

export const appsTable = pgTable("apps", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  categoryId: integer("category_id")
    .notNull()
    .references(() => categoriesTable.id),
  subcategoryId: integer("subcategory_id")
    .references(() => subcategoriesTable.id),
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
