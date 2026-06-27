import express, { Request, Response, NextFunction } from "express";
import {
  changeLanguage,
  testPermission,
  uploadProfile,
  uploadProfileMultiple,
  uploadProfileOptimize,
  getMyPhoto,
  changePassword,
} from "../../../controllers/api/profileController";
import { auth } from "../../../middlewares/auth";
import upload, { uploadMemory } from "../../../middlewares/uploadFile";
import {
  getPost,
  getPostsByPagination,getInfinitePostsByPagination
} from "../../../controllers/api/postController";
import { getCategoryType, getProduct, getProductsByPagination, toggleFavourite } from "../../../controllers/api/productController";

const router = express.Router();
router.post("/change-language", changeLanguage);
router.get("/test-permission", auth, testPermission);

router.patch("/change-password",auth,changePassword);
router.patch("/profile/upload", auth, upload.single("avatar"), uploadProfile);
router.patch(
  "/profile/upload/optimize",
  auth,
  upload.single("avatar"),
  uploadProfileOptimize,
);
router.patch(
  "/profile/upload/multiple",
  auth,
  upload.array("avatar"),
  uploadProfileMultiple,
);

router.get("/profile/view", getMyPhoto); //just testing no auth middleware, private access image

router.get("/posts", auth, getPostsByPagination); // offset pagination
router.get("/posts/infinite", auth, getInfinitePostsByPagination);  // cursor based pagination
router.get("/posts/:id", auth, getPost);


router.get("/products/:id", auth, getProduct);
router.get("/products", auth, getProductsByPagination);  // cursor based pagination

router.get("/filter-type", auth, getCategoryType);

router.patch("/products/toggle-favorite", auth, toggleFavourite);

export default router;
