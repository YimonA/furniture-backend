"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const userController_1 = require("../../../controllers/admin/userController");
const systemController_1 = require("../../../controllers/admin/systemController");
const uploadFile_1 = __importDefault(require("../../../middlewares/uploadFile"));
const postController_1 = require("../../../controllers/admin/postController");
const router = express_1.default.Router();
router.get("/users", userController_1.getAllUsers);
router.post("/maintenance", systemController_1.setMaintenance);
router.post("/posts", uploadFile_1.default.single("image"), postController_1.createPost);
router.patch("/posts", uploadFile_1.default.single("image"), postController_1.updatePost);
router.delete("/posts/:postId", postController_1.deletePost);
exports.default = router;
//# sourceMappingURL=index.js.map