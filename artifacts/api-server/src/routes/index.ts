import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import usersRouter from "./users";
import notificationsRouter from "./notifications";
import applicationsRouter from "./applications";
import candidatesRouter from "./candidates";
import geminiRouter from "./gemini";
import agentRouter from "./agent";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(usersRouter);
router.use(notificationsRouter);
router.use(applicationsRouter);
router.use(candidatesRouter);
router.use(geminiRouter);
router.use(agentRouter);

export default router;
