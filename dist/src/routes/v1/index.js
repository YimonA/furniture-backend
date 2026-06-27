"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const authorise_1 = require("../../middlewares/authorise");
const auth_1 = __importDefault(require("./auth"));
const admin_1 = __importDefault(require("./admin"));
const api_1 = __importDefault(require("./api"));
const auth_2 = require("../../middlewares/auth");
const maintenance_1 = require("../../middlewares/maintenance");
const router = express_1.default.Router();
// router.use("/api/v1", healthRoutes);
// router.use("/api/v1", authRoutes);
// router.use("/api/v1/user", userRoutes);
// router.use("/api/v1/admins", auth,authorise(true,"ADMIN"), adminRoutes);
// maintenance mode open
router.use("/api/v1", maintenance_1.maintenance, auth_1.default);
router.use("/api/v1/users", maintenance_1.maintenance, api_1.default);
router.use("/api/v1/admins", maintenance_1.maintenance, auth_2.auth, (0, authorise_1.authorise)(true, "ADMIN"), admin_1.default);
exports.default = router;
//# sourceMappingURL=index.js.map