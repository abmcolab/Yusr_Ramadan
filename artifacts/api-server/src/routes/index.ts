import { Router, type IRouter } from "express";
import healthRouter from "./health";
import nearbyRouter from "./nearby";
import charityRouter from "./charity";
import ayahRouter from "./ayah";
import aiRouter from "./ai";

const router: IRouter = Router();

router.use(healthRouter);
router.use(nearbyRouter);
router.use(charityRouter);
router.use(ayahRouter);
router.use(aiRouter);

export default router;
