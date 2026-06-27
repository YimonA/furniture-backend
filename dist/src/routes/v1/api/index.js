"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const profileController_1 = require("../../../controllers/api/profileController");
const auth_1 = require("../../../middlewares/auth");
const uploadFile_1 = __importDefault(require("../../../middlewares/uploadFile"));
const postController_1 = require("../../../controllers/api/postController");
const router = express_1.default.Router();
router.post("/change-language", profileController_1.changeLanguage);
router.get("/test-permission", auth_1.auth, profileController_1.testPermission);
router.patch("/profile/upload", auth_1.auth, uploadFile_1.default.single("avatar"), profileController_1.uploadProfile);
router.patch("/profile/upload/optimize", auth_1.auth, uploadFile_1.default.single("avatar"), profileController_1.uploadProfileOptimize);
router.patch("/profile/upload/multiple", auth_1.auth, uploadFile_1.default.array("avatar"), profileController_1.uploadProfileMultiple);
router.get("/profile/view", profileController_1.getMyPhoto); //just testing no auth middleware, private access image
router.get("posts", auth_1.auth, postController_1.getPostsByPagination);
router.get("posts/infinite", auth_1.auth, postController_1.getInfinitePostsByPagination);
router.get("posts/:id", auth_1.auth, postController_1.getPost);
exports.default = router;
//# sourceMappingURL=index.js.map