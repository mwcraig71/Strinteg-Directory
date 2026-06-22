import { Router, type IRouter } from "express";
import healthRouter from "./health";
import appsRouter from "./apps";
import usersRouter from "./users";

const router: IRouter = Router();

router.use(healthRouter);
router.use(appsRouter);
router.use(usersRouter);

export default router;
