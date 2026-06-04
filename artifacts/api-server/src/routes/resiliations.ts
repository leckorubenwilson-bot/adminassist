import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, resiliationsTable } from "@workspace/db";
import {
  CreateResiliationBody,
  GetResiliationParams,
  GetResiliationResponse,
  ListResiliationsResponse,
  GetResiliationStatsResponse,
  UpdateResiliationParams,
  UpdateResiliationBody,
  UpdateResiliationResponse,
  DeleteResiliationParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/resiliations/stats", async (_req, res): Promise<void> => {
  const rows = await db
    .select({ statut: resiliationsTable.statut, count: sql<number>`count(*)::int` })
    .from(resiliationsTable)
    .groupBy(resiliationsTable.statut);

  const statsMap: Record<string, number> = {};
  let total = 0;
  for (const row of rows) {
    statsMap[row.statut] = row.count;
    total += row.count;
  }

  res.json(
    GetResiliationStatsResponse.parse({
      total,
      enAttente: statsMap["en_attente"] ?? 0,
      envoyees: statsMap["envoyee"] ?? 0,
      confirmees: statsMap["confirmee"] ?? 0,
      refusees: statsMap["refusee"] ?? 0,
    })
  );
});

router.get("/resiliations", async (_req, res): Promise<void> => {
  const items = await db.select().from(resiliationsTable).orderBy(resiliationsTable.createdAt);
  res.json(ListResiliationsResponse.parse(items));
});

router.post("/resiliations", async (req, res): Promise<void> => {
  const parsed = CreateResiliationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [item] = await db.insert(resiliationsTable).values(parsed.data).returning();
  res.status(201).json(GetResiliationResponse.parse(item));
});

router.get("/resiliations/:id", async (req, res): Promise<void> => {
  const params = GetResiliationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [item] = await db.select().from(resiliationsTable).where(eq(resiliationsTable.id, params.data.id));
  if (!item) {
    res.status(404).json({ error: "Résiliation non trouvée" });
    return;
  }
  res.json(GetResiliationResponse.parse(item));
});

router.patch("/resiliations/:id", async (req, res): Promise<void> => {
  const params = UpdateResiliationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateResiliationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [item] = await db
    .update(resiliationsTable)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(resiliationsTable.id, params.data.id))
    .returning();
  if (!item) {
    res.status(404).json({ error: "Résiliation non trouvée" });
    return;
  }
  res.json(UpdateResiliationResponse.parse(item));
});

router.delete("/resiliations/:id", async (req, res): Promise<void> => {
  const params = DeleteResiliationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [item] = await db.delete(resiliationsTable).where(eq(resiliationsTable.id, params.data.id)).returning();
  if (!item) {
    res.status(404).json({ error: "Résiliation non trouvée" });
    return;
  }
  res.sendStatus(204);
});

export default router;
