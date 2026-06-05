import { Router, type IRouter } from "express";
import { eq, sql, sum } from "drizzle-orm";
import { db, remboursementsTable } from "@workspace/db";
import {
  CreateRemboursementBody,
  GetRemboursementParams,
  GetRemboursementResponse,
  ListRemboursementsResponse,
  GetRemboursementStatsResponse,
  UpdateRemboursementParams,
  UpdateRemboursementBody,
  UpdateRemboursementResponse,
  DeleteRemboursementParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

type DbRemboursement = typeof remboursementsTable.$inferSelect;

function normalize(item: DbRemboursement) {
  return { ...item, montant: Number(item.montant) };
}

router.get("/remboursements/stats", async (_req, res): Promise<void> => {
  const rows = await db
    .select({ statut: remboursementsTable.statut, count: sql<number>`count(*)::int` })
    .from(remboursementsTable)
    .groupBy(remboursementsTable.statut);

  const statsMap: Record<string, number> = {};
  let total = 0;
  for (const row of rows) {
    statsMap[row.statut] = row.count;
    total += row.count;
  }

  const montantResult = await db
    .select({ total: sum(remboursementsTable.montant) })
    .from(remboursementsTable);

  res.json(
    GetRemboursementStatsResponse.parse({
      total,
      enAttente: statsMap["en_attente"] ?? 0,
      soumis: statsMap["soumis"] ?? 0,
      approuves: statsMap["approuve"] ?? 0,
      rembourses: statsMap["rembourse"] ?? 0,
      rejetes: statsMap["rejete"] ?? 0,
      montantTotal: parseFloat(montantResult[0]?.total ?? "0"),
    })
  );
});

router.get("/remboursements", async (_req, res): Promise<void> => {
  const items = await db.select().from(remboursementsTable).orderBy(remboursementsTable.createdAt);
  res.json(ListRemboursementsResponse.parse(items.map(normalize)));
});

router.post("/remboursements", async (req, res): Promise<void> => {
  const parsed = CreateRemboursementBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const insertData = {
    ...parsed.data,
    montant: String(parsed.data.montant),
  };
  const [item] = await db.insert(remboursementsTable).values(insertData).returning();
  res.status(201).json(GetRemboursementResponse.parse(normalize(item)));
});

router.get("/remboursements/:id", async (req, res): Promise<void> => {
  const params = GetRemboursementParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [item] = await db.select().from(remboursementsTable).where(eq(remboursementsTable.id, params.data.id));
  if (!item) {
    res.status(404).json({ error: "Remboursement non trouvé" });
    return;
  }
  res.json(GetRemboursementResponse.parse(normalize(item)));
});

router.patch("/remboursements/:id", async (req, res): Promise<void> => {
  const params = UpdateRemboursementParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateRemboursementBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [item] = await db
    .update(remboursementsTable)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(remboursementsTable.id, params.data.id))
    .returning();
  if (!item) {
    res.status(404).json({ error: "Remboursement non trouvé" });
    return;
  }
  res.json(UpdateRemboursementResponse.parse(normalize(item)));
});

router.delete("/remboursements/:id", async (req, res): Promise<void> => {
  const params = DeleteRemboursementParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [item] = await db.delete(remboursementsTable).where(eq(remboursementsTable.id, params.data.id)).returning();
  if (!item) {
    res.status(404).json({ error: "Remboursement non trouvé" });
    return;
  }
  res.sendStatus(204);
});

export default router;
