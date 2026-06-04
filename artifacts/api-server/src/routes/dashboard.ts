import { Router, type IRouter } from "express";
import { sql, eq } from "drizzle-orm";
import { db, documentsTable, resiliationsTable, remboursementsTable, conversations } from "@workspace/db";
import { GetDashboardSummaryResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const [docsCount] = await db.select({ count: sql<number>`count(*)::int` }).from(documentsTable);
  const [resiliationsCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(resiliationsTable)
    .where(eq(resiliationsTable.statut, "en_attente"));
  const [remboursementsCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(remboursementsTable)
    .where(eq(remboursementsTable.statut, "en_attente"));
  const [convsCount] = await db.select({ count: sql<number>`count(*)::int` }).from(conversations);

  res.json(
    GetDashboardSummaryResponse.parse({
      documentsTotal: docsCount?.count ?? 0,
      resiliationsEnAttente: resiliationsCount?.count ?? 0,
      remboursementsEnAttente: remboursementsCount?.count ?? 0,
      conversationsTotal: convsCount?.count ?? 0,
    })
  );
});

export default router;
