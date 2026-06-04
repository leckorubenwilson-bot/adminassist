import { Router, type IRouter } from "express";
import { ObjectStorageService } from "../lib/objectStorage";

const router: IRouter = Router();
const storage = new ObjectStorageService();

router.post("/storage/uploads/request-url", async (req, res): Promise<void> => {
  try {
    const uploadURL = await storage.getObjectEntityUploadURL();
    const normalized = storage.normalizeObjectEntityPath(uploadURL);
    res.json({ uploadURL, objectPath: normalized });
  } catch (err) {
    req.log.error({ err }, "Failed to generate upload URL");
    res.status(500).json({ error: "Impossible de générer l'URL d'upload" });
  }
});

router.get("/storage/objects/{*splat}", async (req, res): Promise<void> => {
  try {
    const objectPath = "/objects/" + (req.params as Record<string, string>)["splat"];
    const file = await storage.getObjectEntityFile(objectPath);
    const response = await storage.downloadObject(file);
    const arrayBuffer = await response.arrayBuffer();
    const contentType = response.headers.get("content-type") ?? "application/octet-stream";
    res.setHeader("Content-Type", contentType);
    res.send(Buffer.from(arrayBuffer));
  } catch (err: unknown) {
    if (err instanceof Error && err.message.includes("not found")) {
      res.status(404).json({ error: "Fichier non trouvé" });
      return;
    }
    req.log.error({ err }, "Failed to serve object");
    res.status(500).json({ error: "Erreur lors de la récupération du fichier" });
  }
});

export default router;
