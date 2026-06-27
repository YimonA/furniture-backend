"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getInfinitePostsByPagination = exports.getPostsByPagination = exports.getPost = void 0;
const express_validator_1 = require("express-validator");
const errorCode_1 = require("../../../config/errorCode");
const authService_1 = require("../../services/authService");
const auth_1 = require("../../utils/auth");
const error_1 = require("../../utils/error");
const postService_1 = require("../../services/postService");
exports.getPost = [
    (0, express_validator_1.param)("id", "post Id is required.").isInt({ gt: 0 }),
    async (req, res, next) => {
        const errors = (0, express_validator_1.validationResult)(req).array({ onlyFirstError: true });
        if (errors.length > 0) {
            // console.log({errors:errors[0].msg})
            return next((0, error_1.createError)(errors[0].msg, 400, errorCode_1.errorCode.invalid));
        }
        const postId = req.params.id;
        const userId = req.userId;
        const user = await (0, authService_1.getUserById)(userId);
        (0, auth_1.checkUserIfNotExist)(user);
        const post = await (0, postService_1.getPostById)(+postId);
        console.log('------post', post);
        res.status(200).json({ message: "ok", post });
    },
];
exports.getPostsByPagination = [
    (0, express_validator_1.body)("phone", "Invalid Phone number")
        .trim()
        .notEmpty()
        .matches("^[0-9]+$")
        .isLength({ min: 5, max: 12 }),
    async (req, res, next) => {
        const errors = (0, express_validator_1.validationResult)(req).array({ onlyFirstError: true });
        if (errors.length > 0) {
            // console.log({errors:errors[0].msg})
            return next((0, error_1.createError)(errors[0].msg, 400, errorCode_1.errorCode.invalid));
        }
        const { phone, password, token } = req.body;
        res.status(200).json({ message: "ok" });
    },
];
exports.getInfinitePostsByPagination = [
    (0, express_validator_1.body)("phone", "Invalid Phone number")
        .trim()
        .notEmpty()
        .matches("^[0-9]+$")
        .isLength({ min: 5, max: 12 }),
    async (req, res, next) => {
        const errors = (0, express_validator_1.validationResult)(req).array({ onlyFirstError: true });
        if (errors.length > 0) {
            // console.log({errors:errors[0].msg})
            return next((0, error_1.createError)(errors[0].msg, 400, errorCode_1.errorCode.invalid));
        }
        const { phone, password, token } = req.body;
        res.status(200).json({ message: "ok" });
    },
];
//# sourceMappingURL=postController.js.map