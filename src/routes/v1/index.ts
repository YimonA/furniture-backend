import express from "express";

import { authorise } from "../../middlewares/authorise";
import healthRoutes from "./health";
import authRoutes from "./auth";
import adminRoutes from "./admin";
import userRoutes from "./api";
import { auth } from "../../middlewares/auth";
import { maintenance } from "../../middlewares/maintenance";

const router=express.Router()

// router.use("/api/v1", healthRoutes);

// router.use("/api/v1", authRoutes);
// router.use("/api/v1/user", userRoutes);
// router.use("/api/v1/admins", auth,authorise(true,"ADMIN"), adminRoutes);

// maintenance mode open
router.use("/api/v1",maintenance, authRoutes);
router.use("/api/v1/users",maintenance, userRoutes);
router.use("/api/v1/admins",maintenance, auth,authorise(true,"ADMIN"), adminRoutes);

export default router;