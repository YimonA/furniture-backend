import express,{ Request, Response, NextFunction } from "express";
import { check } from "../../middlewares/check";
import { healthCheck } from "../../controllers/healthController";

const router=express.Router()
router.get('/health',check,healthCheck)

export default router;