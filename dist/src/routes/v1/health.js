"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const check_1 = require("../../middlewares/check");
const healthController_1 = require("../../controllers/healthController");
const router = express_1.default.Router();
router.get('/health', check_1.check, healthController_1.healthCheck);
exports.default = router;
//# sourceMappingURL=health.js.map