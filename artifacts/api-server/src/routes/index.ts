import { Router, type IRouter } from "express";
import healthRouter from "./health";
import documentsRouter from "./documents";
import resiliationsRouter from "./resiliations";
import remboursementsRouter from "./remboursements";
import openaiRouter from "./openai";
import anthropicRouter from "./anthropic";
import dashboardRouter from "./dashboard";
import storageRouter from "./storage";

const router: IRouter = Router();

router.use(healthRouter);
router.use(documentsRouter);
router.use(resiliationsRouter);
router.use(remboursementsRouter);
router.use(openaiRouter);
router.use(anthropicRouter);
router.use(dashboardRouter);
router.use(storageRouter);

export default router;
