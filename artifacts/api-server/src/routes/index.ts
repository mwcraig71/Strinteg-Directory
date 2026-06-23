import { Router, type IRouter } from "express";
import healthRouter from "./health";
import appsRouter from "./apps";
import usersRouter from "./users";
import categoriesRouter from "./categories";

const router: IRouter = Router();

router.use(healthRouter);
router.use(appsRouter);
router.use(usersRouter);
router.use(categoriesRouter);

export default router;
