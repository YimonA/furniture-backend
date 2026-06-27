"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deletePost = exports.updatePost = exports.createPost = void 0;
const express_validator_1 = require("express-validator");
const sanitize_html_1 = __importDefault(require("sanitize-html"));
const path_1 = __importDefault(require("path"));
const promises_1 = require("fs/promises");
const errorCode_1 = require("../../../config/errorCode");
const authService_1 = require("../../services/authService");
const auth_1 = require("../../utils/auth");
const error_1 = require("../../utils/error");
const check_1 = require("../../utils/check");
const imageQueue_1 = __importDefault(require("../../jobs/queues/imageQueue"));
const postService_1 = require("../../services/postService");
const removeFiles = async (originalFile, optimizedFile) => {
    try {
        const originalFilePath = path_1.default.join(__dirname, "../../..", "/uploads/images", originalFile);
        await (0, promises_1.unlink)(originalFilePath);
        if (optimizedFile) {
            const optimizedFilePath = path_1.default.join(__dirname, "../../..", "/uploads/optimize", optimizedFile);
            await (0, promises_1.unlink)(optimizedFilePath);
        }
    }
    catch (err) {
        console.log("error", err);
    }
};
exports.createPost = [
    (0, express_validator_1.body)("title", "Title is required.").trim().notEmpty().escape(),
    (0, express_validator_1.body)("content", "Content is required.").trim().notEmpty().escape(),
    (0, express_validator_1.body)("body", "Body is required.")
        .trim()
        .notEmpty()
        .customSanitizer((value) => (0, sanitize_html_1.default)(value))
        .notEmpty(),
    (0, express_validator_1.body)("category", "Category is required.").trim().notEmpty().escape(),
    (0, express_validator_1.body)("type", "Type is required.").trim().notEmpty().escape(),
    (0, express_validator_1.body)("tags", "Tag is invalid.")
        .optional({ nullable: true })
        .customSanitizer((value) => {
        if (value) {
            return value.split(",").filter((tag) => tag.trim() !== "");
        }
        return value;
    }),
    async (req, res, next) => {
        const errors = (0, express_validator_1.validationResult)(req).array({ onlyFirstError: true });
        // If validation error occurs
        if (errors.length > 0) {
            if (req.file) {
                await removeFiles(req.file.filename, null);
            }
            return next((0, error_1.createError)(errors[0].msg, 400, errorCode_1.errorCode.invalid));
        }
        const { title, content, body, category, type, tags } = req.body;
        const userId = req.userId;
        // const user = req.user;
        (0, check_1.checkUploadFile)(req.file);
        const user = await (0, authService_1.getUserById)(userId);
        // if (!user) {
        //   if (req.file) {
        //     await removeFiles(req.file.filename, null);
        //   }
        //   return next(
        //     createError(
        //       "This user has not registered.",
        //       401,
        //       errorCode.unauthenticated
        //     )
        //   );
        // }
        const splitFileName = req.file?.filename.split(".")[0];
        await imageQueue_1.default.add("optimize-image", {
            filePath: req.file?.path,
            fileName: `${splitFileName}.webp`,
            width: 835,
            height: 577,
            quality: 100,
        }, {
            attempts: 3,
            backoff: {
                type: "exponential",
                delay: 1000,
            },
        });
        const data = {
            title,
            content,
            body,
            image: req.file.filename,
            authorId: user.id,
            category,
            type,
            tags,
        };
        const post = await (0, postService_1.createAPost)(data);
        // await cacheQueue.add(
        //   "invalidate-post-cache",
        //   {
        //     pattern: "posts:*",
        //   },
        //   {
        //     jobId: `invalidate-${Date.now()}`,
        //     priority: 1,
        //   },
        // );
        res
            .status(201)
            .json({ message: "Successfully created a new post.", postId: post.id });
    },
];
exports.updatePost = [
    (0, express_validator_1.body)("postId", "Post Id is required.").isInt({ min: 1 }),
    (0, express_validator_1.body)("title", "Title is required.").trim().notEmpty().escape(),
    (0, express_validator_1.body)("content", "Content is required.").trim().notEmpty().escape(),
    (0, express_validator_1.body)("body", "Body is required.")
        .trim()
        .notEmpty()
        .customSanitizer((value) => (0, sanitize_html_1.default)(value))
        .notEmpty(),
    (0, express_validator_1.body)("category", "Category is required.").trim().notEmpty().escape(),
    (0, express_validator_1.body)("type", "Type is required.").trim().notEmpty().escape(),
    (0, express_validator_1.body)("tags", "Tag is invalid.")
        .optional({ nullable: true })
        .customSanitizer((value) => {
        if (value) {
            return value.split(",").filter((tag) => tag.trim() !== "");
        }
        return value;
    }),
    async (req, res, next) => {
        const errors = (0, express_validator_1.validationResult)(req).array({ onlyFirstError: true });
        // If validation error occurs
        if (errors.length > 0) {
            if (req.file) {
                await removeFiles(req.file.filename, null);
            }
            return next((0, error_1.createError)(errors[0].msg, 400, errorCode_1.errorCode.invalid));
        }
        const { postId, title, content, body, category, type, tags } = req.body;
        const userId = req.userId;
        // const user = req.user;
        const user = await (0, authService_1.getUserById)(userId);
        // if (!user) {
        //   if (req.file) {
        //     await removeFiles(req.file.filename, null);
        //   }
        //   return next(
        //     createError(
        //       "This user has not registered.",
        //       401,
        //       errorCode.unauthenticated
        //     )
        //   );
        // }
        const post = await (0, postService_1.getPostById)(+postId); // "8" -> 8
        if (!post) {
            if (req.file) {
                await removeFiles(req.file.filename, null);
            }
            return next((0, error_1.createError)("This data model does not exist.", 401, errorCode_1.errorCode.invalid));
        }
        // admin A ---> Post A --> update/delete
        // admin B ---> update/delete --> Post A X
        if (user.id !== post.authorId) {
            if (req.file) {
                await removeFiles(req.file.filename, null);
            }
            return next((0, error_1.createError)("This action is not allowed.", 403, errorCode_1.errorCode.unauthorised));
        }
        const data = {
            title,
            content,
            body,
            image: req.file,
            category,
            type,
            tags,
        };
        if (req.file) {
            data.image = req.file.filename;
            const splitFileName = req.file.filename.split(".")[0];
            await imageQueue_1.default.add("optimize-image", {
                filePath: req.file?.path,
                fileName: `${splitFileName}.webp`,
                width: 835,
                height: 577,
                quality: 100,
            }, {
                attempts: 3,
                backoff: {
                    type: "exponential",
                    delay: 1000,
                },
            });
            const optimizedFile = post.image.split(".")[0] + ".webp";
            await removeFiles(post.image, optimizedFile);
        }
        const postUpdated = await (0, postService_1.updateAPost)(post.id, data);
        // await cacheQueue.add(
        //   "invalidate-post-cache",
        //   {
        //     pattern: "posts:*",
        //   },
        //   {
        //     jobId: `invalidate-${Date.now()}`,
        //     priority: 1,
        //   },
        // );
        res.status(200).json({
            message: "Successfully updated the post.",
            postId: postUpdated.id,
        });
    },
];
exports.deletePost = [
    (0, express_validator_1.param)("postId")
        .optional()
        .trim()
        .notEmpty()
        .isInt({ min: 1 }),
    (0, express_validator_1.body)("postId")
        .optional()
        .trim()
        .notEmpty()
        .isInt({ min: 1 }),
    async (req, res, next) => {
        const postId = req.params.postId ?? req.body.postId;
        if (!postId) {
            return next((0, error_1.createError)("Post Id is required.", 400, errorCode_1.errorCode.invalid));
        }
        const errors = (0, express_validator_1.validationResult)(req).array({ onlyFirstError: true });
        if (errors.length > 0) {
            // console.log({errors:errors[0].msg})
            return next((0, error_1.createError)(errors[0].msg, 400, errorCode_1.errorCode.invalid));
        }
        const userId = req.userId;
        const user = await (0, authService_1.getUserById)(userId);
        (0, auth_1.checkUserIfNotExist)(user);
        const post = await (0, postService_1.getPostById)(+postId);
        (0, check_1.checkModelIfExist)(post);
        if (user.id !== post.authorId) {
            return next((0, error_1.createError)("This action is not allowed.", 403, errorCode_1.errorCode.unauthorised));
        }
        const postDeleted = await (0, postService_1.deleteAPost)(post.id);
        const optimizedFile = post?.image.split(".")[0] + ".webp";
        await removeFiles(post.image, optimizedFile);
        res
            .status(200)
            .json({ message: "Successfully delete the post.", postId: postDeleted });
    },
];
//# sourceMappingURL=postController.js.map