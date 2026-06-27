"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const authController_1 = require("../../controllers/authController");
const router = express_1.default.Router();
router.post("/register", authController_1.register);
router.post("/verify-otp", authController_1.verifyOtp);
router.post("/confirm-password", authController_1.confirmPassword);
router.post("/login", authController_1.login);
router.post("/logout", authController_1.logout);
router.post("/forgot-password", authController_1.forgotPassword);
router.post("/verify", authController_1.verifyOtpForPassword);
router.post("/reset-password", authController_1.resetPassword);
// router.post("/refresh", setRefreshToken);
exports.default = router;
//# sourceMappingURL=auth.js.map