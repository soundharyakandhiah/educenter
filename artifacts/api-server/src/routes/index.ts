import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import studentsRouter from "./students";
import teachersRouter from "./teachers";
import classesRouter from "./classes";
import attendanceRouter from "./attendance";
import assessmentsRouter from "./assessments";
import assignmentsRouter from "./assignments";
import notificationsRouter from "./notifications";
import analyticsRouter from "./analytics";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/students", studentsRouter);
router.use("/teachers", teachersRouter);
router.use("/classes", classesRouter);
router.use("/attendance", attendanceRouter);
router.use("/assessments", assessmentsRouter);
router.use("/assignments", assignmentsRouter);
router.use("/notifications", notificationsRouter);
router.use("/analytics", analyticsRouter);

export default router;
