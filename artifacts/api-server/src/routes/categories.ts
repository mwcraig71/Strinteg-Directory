import { Router } from "express";
import { db, categoriesTable, subcategoriesTable } from "@workspace/db";
import { eq, asc } from "drizzle-orm";
import {
  CreateCategoryBody,
  UpdateCategoryParams,
  UpdateCategoryBody,
  DeleteCategoryParams,
  CreateSubcategoryParams,
  CreateSubcategoryBody,
  UpdateSubcategoryParams,
  UpdateSubcategoryBody,
  DeleteSubcategoryParams,
} from "@workspace/api-zod";
import {
  requireStrintegEmail,
  requireAdmin,
} from "../middlewares/strintegEmail";

const router = Router();

router.use(requireStrintegEmail);

router.get("/categories", async (req, res) => {
  try {
    const categories = await db
      .select()
      .from(categoriesTable)
      .orderBy(asc(categoriesTable.sortOrder), asc(categoriesTable.name));

    const subcategories = await db
      .select()
      .from(subcategoriesTable)
      .orderBy(asc(subcategoriesTable.sortOrder), asc(subcategoriesTable.name));

    const result = categories.map((cat) => ({
      ...cat,
      subcategories: subcategories.filter((s) => s.categoryId === cat.id),
    }));

    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to list categories");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/categories", requireAdmin, async (req, res) => {
  const body = CreateCategoryBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Invalid request body", details: body.error.issues });
    return;
  }

  try {
    const maxOrder = await db
      .select({ sortOrder: categoriesTable.sortOrder })
      .from(categoriesTable)
      .orderBy(asc(categoriesTable.sortOrder));

    const nextOrder = maxOrder.length > 0
      ? Math.max(...maxOrder.map((r) => r.sortOrder)) + 1
      : 0;

    const [cat] = await db
      .insert(categoriesTable)
      .values({ name: body.data.name, sortOrder: body.data.sortOrder ?? nextOrder })
      .returning();

    res.status(201).json(cat);
  } catch (err) {
    req.log.error({ err }, "Failed to create category");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/categories/:id", requireAdmin, async (req, res) => {
  const params = UpdateCategoryParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const body = UpdateCategoryBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Invalid request body", details: body.error.issues });
    return;
  }

  try {
    const [existing] = await db
      .select()
      .from(categoriesTable)
      .where(eq(categoriesTable.id, params.data.id));

    if (!existing) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    const [cat] = await db
      .update(categoriesTable)
      .set(body.data)
      .where(eq(categoriesTable.id, params.data.id))
      .returning();

    res.json(cat);
  } catch (err) {
    req.log.error({ err }, "Failed to update category");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/categories/:id", requireAdmin, async (req, res) => {
  const params = DeleteCategoryParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  try {
    const [existing] = await db
      .select()
      .from(categoriesTable)
      .where(eq(categoriesTable.id, params.data.id));

    if (!existing) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    await db.delete(categoriesTable).where(eq(categoriesTable.id, params.data.id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete category");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/categories/:id/subcategories", requireAdmin, async (req, res) => {
  const params = CreateSubcategoryParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid category ID" });
    return;
  }

  const body = CreateSubcategoryBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Invalid request body", details: body.error.issues });
    return;
  }

  try {
    const [cat] = await db
      .select()
      .from(categoriesTable)
      .where(eq(categoriesTable.id, params.data.id));

    if (!cat) {
      res.status(404).json({ error: "Category not found" });
      return;
    }

    const existing = await db
      .select({ sortOrder: subcategoriesTable.sortOrder })
      .from(subcategoriesTable)
      .where(eq(subcategoriesTable.categoryId, params.data.id))
      .orderBy(asc(subcategoriesTable.sortOrder));

    const nextOrder = existing.length > 0
      ? Math.max(...existing.map((r) => r.sortOrder)) + 1
      : 0;

    const [sub] = await db
      .insert(subcategoriesTable)
      .values({
        categoryId: params.data.id,
        name: body.data.name,
        sortOrder: body.data.sortOrder ?? nextOrder,
      })
      .returning();

    res.status(201).json(sub);
  } catch (err) {
    req.log.error({ err }, "Failed to create subcategory");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/subcategories/:id", requireAdmin, async (req, res) => {
  const params = UpdateSubcategoryParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const body = UpdateSubcategoryBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Invalid request body", details: body.error.issues });
    return;
  }

  try {
    const [existing] = await db
      .select()
      .from(subcategoriesTable)
      .where(eq(subcategoriesTable.id, params.data.id));

    if (!existing) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    const [sub] = await db
      .update(subcategoriesTable)
      .set(body.data)
      .where(eq(subcategoriesTable.id, params.data.id))
      .returning();

    res.json(sub);
  } catch (err) {
    req.log.error({ err }, "Failed to update subcategory");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/subcategories/:id", requireAdmin, async (req, res) => {
  const params = DeleteSubcategoryParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  try {
    const [existing] = await db
      .select()
      .from(subcategoriesTable)
      .where(eq(subcategoriesTable.id, params.data.id));

    if (!existing) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    await db.delete(subcategoriesTable).where(eq(subcategoriesTable.id, params.data.id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete subcategory");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
