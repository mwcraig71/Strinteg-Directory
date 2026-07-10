import { Router } from "express";
import { db, appsTable, categoriesTable, subcategoriesTable } from "@workspace/db";
import { eq, asc } from "drizzle-orm";
import {
  CreateAppBody,
  UpdateAppBody,
  ListAppsQueryParams,
  GetAppParams,
  UpdateAppParams,
  DeleteAppParams,
} from "@workspace/api-zod";
import { requireStrintegEmail } from "../middlewares/strintegEmail";
import path from "path";
import fs from "fs";
import { IncomingForm } from "formidable";

const router = Router();

router.use(requireStrintegEmail);

const workspaceRoot = process.cwd().endsWith(path.join("artifacts", "api-server"))
  ? path.resolve(process.cwd(), "../..")
  : process.cwd();

const uploadsDir = path.resolve(workspaceRoot, "artifacts/api-server/uploads");

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

router.get("/apps", async (req, res) => {
  try {
    const query = ListAppsQueryParams.safeParse(req.query);
    if (!query.success) {
      res.status(400).json({ error: "Invalid query parameters" });
      return;
    }

    let apps;
    if (query.data.categoryId) {
      apps = await db
        .select()
        .from(appsTable)
        .where(eq(appsTable.categoryId, query.data.categoryId))
        .orderBy(asc(appsTable.name));
    } else {
      apps = await db.select().from(appsTable).orderBy(asc(appsTable.name));
    }

    res.json(apps);
  } catch (err) {
    req.log.error({ err }, "Failed to list apps");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/apps/by-category", async (req, res) => {
  try {
    const categories = await db
      .select()
      .from(categoriesTable)
      .orderBy(asc(categoriesTable.sortOrder), asc(categoriesTable.name));

    const subcategories = await db
      .select()
      .from(subcategoriesTable)
      .orderBy(asc(subcategoriesTable.sortOrder), asc(subcategoriesTable.name));

    const apps = await db.select().from(appsTable).orderBy(asc(appsTable.name));

    const result = categories.map((cat) => {
      const catApps = apps.filter((a) => a.categoryId === cat.id);
      const catSubs = subcategories.filter((s) => s.categoryId === cat.id);

      return {
        category: cat,
        subcategoryGroups: catSubs.map((sub) => ({
          subcategory: sub,
          apps: catApps.filter((a) => a.subcategoryId === sub.id),
        })),
        apps: catApps.filter((a) => a.subcategoryId === null),
      };
    });

    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to list apps by category");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/apps/:id", async (req, res) => {
  try {
    const params = GetAppParams.safeParse({ id: Number(req.params.id) });
    if (!params.success) {
      res.status(400).json({ error: "Invalid ID" });
      return;
    }

    const [app] = await db
      .select()
      .from(appsTable)
      .where(eq(appsTable.id, params.data.id));

    if (!app) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    res.json(app);
  } catch (err) {
    req.log.error({ err }, "Failed to get app");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/apps", async (req, res) => {
  try {
    const body = CreateAppBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: "Invalid request body", details: body.error.issues });
      return;
    }

    const [app] = await db
      .insert(appsTable)
      .values(body.data as any)
      .returning();

    res.status(201).json(app);
  } catch (err) {
    req.log.error({ err }, "Failed to create app");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/apps/:id", async (req, res) => {
  try {
    const params = UpdateAppParams.safeParse({ id: Number(req.params.id) });
    if (!params.success) {
      res.status(400).json({ error: "Invalid ID" });
      return;
    }

    const body = UpdateAppBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: "Invalid request body", details: body.error.issues });
      return;
    }

    const [existing] = await db
      .select()
      .from(appsTable)
      .where(eq(appsTable.id, params.data.id));

    if (!existing) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    const [app] = await db
      .update(appsTable)
      .set({ ...(body.data as any), updatedAt: new Date() })
      .where(eq(appsTable.id, params.data.id))
      .returning();

    res.json(app);
  } catch (err) {
    req.log.error({ err }, "Failed to update app");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/apps/:id", async (req, res) => {
  try {
    const params = DeleteAppParams.safeParse({ id: Number(req.params.id) });
    if (!params.success) {
      res.status(400).json({ error: "Invalid ID" });
      return;
    }

    const [existing] = await db
      .select()
      .from(appsTable)
      .where(eq(appsTable.id, params.data.id));

    if (!existing) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    await db.delete(appsTable).where(eq(appsTable.id, params.data.id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete app");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/apps/:id/upload", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid ID" });
      return;
    }

    const [existing] = await db
      .select()
      .from(appsTable)
      .where(eq(appsTable.id, id));

    if (!existing) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    const form = new IncomingForm({
      uploadDir: uploadsDir,
      keepExtensions: true,
      maxFileSize: 500 * 1024 * 1024,
    });

    form.parse(req, async (err, fields, files) => {
      if (err) {
        req.log.error({ err }, "File upload parse error");
        res.status(500).json({ error: "File upload failed" });
        return;
      }

      const uploadedFile = Array.isArray(files.file) ? files.file[0] : files.file;
      if (!uploadedFile) {
        res.status(400).json({ error: "No file provided" });
        return;
      }

      const fileName = `${id}-${Date.now()}${path.extname(uploadedFile.originalFilename ?? "")}`;
      const destPath = path.join(uploadsDir, fileName);

      fs.renameSync(uploadedFile.filepath, destPath);

      const downloadUrl = `/api/uploads/${fileName}`;

      await db
        .update(appsTable)
        .set({ downloadUrl, updatedAt: new Date() })
        .where(eq(appsTable.id, id));

      // Remove the previously uploaded file (if any) so replaced uploads
      // don't accumulate on disk indefinitely.
      if (existing.downloadUrl?.startsWith("/api/uploads/")) {
        const oldName = path.basename(existing.downloadUrl);
        const oldPath = path.join(uploadsDir, oldName);
        if (oldPath !== destPath && fs.existsSync(oldPath)) {
          fs.unlink(oldPath, (unlinkErr) => {
            if (unlinkErr) {
              req.log.warn({ err: unlinkErr, oldPath }, "Failed to delete replaced upload");
            }
          });
        }
      }

      res.json({ downloadUrl });
    });
  } catch (err) {
    req.log.error({ err }, "Failed to upload file");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
