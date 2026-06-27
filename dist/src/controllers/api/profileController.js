"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMyPhoto = exports.uploadProfileMultiple = exports.uploadProfileOptimize = exports.uploadProfile = exports.testPermission = exports.changeLanguage = void 0;
const express_validator_1 = require("express-validator");
const path_1 = __importDefault(require("path"));
const promises_1 = require("fs/promises");
const errorCode_1 = require("../../../config/errorCode");
const authorise_1 = require("../../utils/authorise");
const authService_1 = require("../../services/authService");
const auth_1 = require("../../utils/auth");
const error_1 = require("../../utils/error");
const check_1 = require("../../utils/check");
const imageQueue_1 = __importDefault(require("../../jobs/queues/imageQueue"));
exports.changeLanguage = [
    (0, express_validator_1.query)("lng", "Invalid Language Code.")
        .trim()
        .notEmpty()
        .matches("^[a-z]+$")
        .isLength({ min: 2, max: 3 }),
    (req, res, next) => {
        const errors = (0, express_validator_1.validationResult)(req).array({ onlyFirstError: true });
        if (errors.length > 0) {
            // console.log({errors:errors[0].msg})
            return next((0, error_1.createError)(errors[0].msg, 400, errorCode_1.errorCode.invalid));
        }
        const { lng } = req.query;
        res.cookie("i18next", lng);
        res.status(200).json({ message: req.t("changeLan", { lang: lng }) });
    },
];
const testPermission = async (req, res, next) => {
    const userId = req.userId;
    const user = await (0, authService_1.getUserById)(userId);
    (0, auth_1.checkUserIfNotExist)(user);
    const info = { title: "Testing Permission" };
    const can = (0, authorise_1.authorise)(true, user.role, "AUTHOR");
    if (can) {
        info.content = "You have permission to access this content.";
    }
    res.status(200).json({ info });
};
exports.testPermission = testPermission;
const uploadProfile = async (req, res, next) => {
    const userId = req.userId;
    const image = req.file;
    const user = await (0, authService_1.getUserById)(userId);
    (0, auth_1.checkUserIfNotExist)(user);
    (0, check_1.checkUploadFile)(image);
    const fileName = image.filename;
    if (user?.image) {
        const filePath = path_1.default.join(__dirname, "../../..", "/uploads/images", user?.image);
        try {
            await (0, promises_1.unlink)(filePath);
        }
        catch (err) {
            console.log("error", err);
        }
    }
    const userData = { image: fileName };
    await (0, authService_1.updateUser)(user?.id, userData);
    res.status(200).json({
        message: "Profile picture uploaded successfully",
        image: fileName,
    });
};
exports.uploadProfile = uploadProfile;
const uploadProfileOptimize = async (req, res, next) => {
    const userId = req.userId;
    const image = req.file;
    const user = await (0, authService_1.getUserById)(userId);
    (0, auth_1.checkUserIfNotExist)(user);
    (0, check_1.checkUploadFile)(image);
    const splitFileName = req.file?.filename.split(".")[0];
    const job = await imageQueue_1.default.add("optimize-image", {
        filePath: req.file?.path,
        fileName: `${splitFileName}.webp`,
        width: 200,
        height: 200,
        quality: 50,
    }, {
        attempts: 3,
        backoff: {
            type: "exponential",
            delay: 1000,
        },
    });
    // try {
    //   const optimizeImgPath = path.join(
    //     __dirname,
    //     "../../..",
    //     "/uploads/images",
    //     fileName,
    //   );
    //   await sharp(req.file?.buffer)
    //     .resize(200, 200)
    //     .webp({ quality: 80 })
    //     .toFile(optimizeImgPath);
    // } catch (err) {
    //   console.error(err);
    //   res.status(500).json({
    //     message: "Image optimization failed",
    //   });
    //   return;
    // }
    if (user?.image) {
        try {
            const originalFilePath = path_1.default.join(__dirname, "../../..", "/uploads/images", user?.image);
            const optimizedFilePath = path_1.default.join(__dirname, "../../..", "/uploads/optimize", user?.image.split(".")[0] + ".webp");
            await (0, promises_1.unlink)(originalFilePath);
            await (0, promises_1.unlink)(optimizedFilePath);
        }
        catch (err) {
            console.log("error", err);
        }
    }
    const userData = { image: req.file?.filename };
    await (0, authService_1.updateUser)(user?.id, userData);
    res.status(200).json({
        message: "Profile picture uploaded successfully",
        image: splitFileName + ".webp",
        jobId: job.id,
    });
};
exports.uploadProfileOptimize = uploadProfileOptimize;
const uploadProfileMultiple = async (req, res, next) => {
    console.log("req.files ---------------", req.files);
    //   const userId = req.userId;
    //   const images = req.files;
    //   const user = await getUserById(userId!);
    //   checkUserIfNotExist(user);
    //   const fileNames:string[] = [];
    // images?.forEach((image:Express.Multer.File) => (
    //     checkUploadFile(images);
    //     fileNames.push(image.filename);
    // )
    res.status(200).json({
        message: "Multiple Profile picture uploaded successfully",
    });
};
exports.uploadProfileMultiple = uploadProfileMultiple;
const getMyPhoto = async (req, res, next) => {
    const file = path_1.default.join(__dirname, "../../..", "/uploads/images", "1780649422620-796439876-3.jpg");
    res.sendFile(file, (err) => res.status(404).send("File not found"));
};
exports.getMyPhoto = getMyPhoto;
//# sourceMappingURL=profileController.js.map