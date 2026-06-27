"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.resetPassword = exports.verifyOtpForPassword = exports.forgotPassword = exports.logout = exports.login = exports.confirmPassword = exports.verifyOtp = exports.register = void 0;
const express_validator_1 = require("express-validator");
const authService_1 = require("../services/authService");
const auth_1 = require("../utils/auth");
const generate_1 = require("../utils/generate");
const bcrypt_1 = __importDefault(require("bcrypt"));
const moment_1 = __importDefault(require("moment"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const errorCode_1 = require("../../config/errorCode");
const error_1 = require("../utils/error");
exports.register = [
    (0, express_validator_1.body)("phone", "Invalid Phone number")
        .trim()
        .notEmpty()
        .matches("^[0-9]+$")
        .isLength({ min: 5, max: 12 }),
    //.withMessage("Phone number must be between 5 and 12 digits"),
    async (req, res, next) => {
        const errors = (0, express_validator_1.validationResult)(req).array({ onlyFirstError: true });
        if (errors.length > 0) {
            // console.log({errors:errors[0].msg})
            return next((0, error_1.createError)(errors[0].msg, 401, errorCode_1.errorCode.invalid));
        }
        let phone = req.body.phone;
        if (phone.slice(0, 2) === "09") {
            phone = phone.substring(2, phone.length);
        }
        const user = await (0, authService_1.getUserByPhone)(phone);
        (0, auth_1.checkUserExits)(user);
        const otp = "123456";
        //const otp = generateOtp();
        const salt = await bcrypt_1.default.genSalt(10);
        const hashedOtp = await bcrypt_1.default.hash(otp.toString(), salt);
        const token = (0, generate_1.generateToken)();
        let result;
        const otpRow = await (0, authService_1.getOtpByPhone)(phone);
        if (!otpRow) {
            const otpData = {
                phone,
                otp: hashedOtp,
                rememberToken: token,
                count: 1,
            };
            result = await (0, authService_1.createOtp)(otpData);
        }
        else {
            const lastOtpRequest = new Date(otpRow.updatedAt).toLocaleDateString();
            const today = new Date().toLocaleDateString();
            const isSameDate = lastOtpRequest === today;
            (0, auth_1.checkOtpErrorIfSameDate)(isSameDate, otpRow.error);
            if (!isSameDate) {
                const otpData = {
                    otp: hashedOtp,
                    rememberToken: token,
                    count: 1,
                    error: 0,
                };
                result = await (0, authService_1.updateOtp)(otpRow.id, otpData);
            }
            else {
                if (otpRow.count === 3) {
                    return next((0, error_1.createError)("Otp is allowed only 3 times per day.", 405, errorCode_1.errorCode.overLimit));
                }
                else {
                    const otpData = {
                        otp: hashedOtp,
                        rememberToken: token,
                        count: { increment: 1 },
                    };
                    result = await (0, authService_1.updateOtp)(otpRow.id, otpData);
                }
            }
        }
        res.status(200).json({
            message: `We are sending otp to 09${result.phone}`,
            phone: result.phone,
            token: result.rememberToken,
        });
    },
];
exports.verifyOtp = [
    (0, express_validator_1.body)("phone", "Invalid Phone number")
        .trim()
        .notEmpty()
        .matches("^[0-9]+$")
        .isLength({ min: 5, max: 12 }),
    (0, express_validator_1.body)("otp", "Invalid OTP")
        .trim()
        .notEmpty()
        .matches("^[0-9]+$")
        .isLength({ min: 6, max: 6 }),
    (0, express_validator_1.body)("token", "Invalid Token").trim().notEmpty().escape(),
    async (req, res, next) => {
        const errors = (0, express_validator_1.validationResult)(req).array({ onlyFirstError: true });
        if (errors.length > 0) {
            // console.log({errors:errors[0].msg})
            return next((0, error_1.createError)(errors[0].msg, 400, errorCode_1.errorCode.invalid));
        }
        const { phone, otp, token } = req.body;
        const user = await (0, authService_1.getUserByPhone)(phone);
        (0, auth_1.checkUserExits)(user);
        const otpRow = await (0, authService_1.getOtpByPhone)(phone);
        (0, auth_1.checkOtpRow)(otpRow);
        const lastOtpVerify = new Date(otpRow.updatedAt).toLocaleDateString();
        const today = new Date().toLocaleDateString();
        const isSameDate = lastOtpVerify === today;
        (0, auth_1.checkOtpErrorIfSameDate)(isSameDate, otpRow.error);
        //token wrong
        if (otpRow?.rememberToken !== token) {
            const otpData = {
                error: 5,
            };
            await (0, authService_1.updateOtp)(otpRow.id, otpData);
            return next((0, error_1.createError)("Invalid token.", 400, errorCode_1.errorCode.invalid));
        }
        //otp is expired
        const isExpired = (0, moment_1.default)().diff(otpRow?.updatedAt, "minutes") > 2;
        if (isExpired) {
            return next((0, error_1.createError)("OTP is expired.", 403, errorCode_1.errorCode.otpExpired));
        }
        const isMatchOtp = await bcrypt_1.default.compare(otp, otpRow.otp);
        // otp wrong
        if (!isMatchOtp) {
            if (!isSameDate) {
                const otpData = {
                    error: 1,
                };
                await (0, authService_1.updateOtp)(otpRow.id, otpData);
            }
            else {
                const otpData = {
                    error: { increment: 1 },
                };
                await (0, authService_1.updateOtp)(otpRow.id, otpData);
            }
            return next((0, error_1.createError)("OTP is invalid.", 401, errorCode_1.errorCode.invalid));
        }
        // all are ok
        const verifyToken = (0, generate_1.generateToken)();
        const otpData = {
            verifyToken,
            error: 0,
            count: 1,
        };
        const result = await (0, authService_1.updateOtp)(otpRow.id, otpData);
        res.status(200).json({
            message: "Otp is verified successfully.",
            phone: result.phone,
            token: result.verifyToken,
        });
    },
];
exports.confirmPassword = [
    (0, express_validator_1.body)("phone", "Invalid Phone number")
        .trim()
        .notEmpty()
        .matches("^[0-9]+$")
        .isLength({ min: 5, max: 12 }),
    (0, express_validator_1.body)("password", "Password must be 8 digits.")
        .trim()
        .notEmpty()
        .matches("^[0-9]+$")
        .isLength({ min: 8, max: 8 }),
    (0, express_validator_1.body)("token", "Invalid Token").trim().notEmpty().escape(),
    async (req, res, next) => {
        const errors = (0, express_validator_1.validationResult)(req).array({ onlyFirstError: true });
        if (errors.length > 0) {
            // console.log({errors:errors[0].msg})
            return next((0, error_1.createError)(errors[0].msg, 400, errorCode_1.errorCode.invalid));
        }
        const { phone, password, token } = req.body;
        const user = await (0, authService_1.getUserByPhone)(phone);
        (0, auth_1.checkUserExits)(user);
        const otpRow = await (0, authService_1.getOtpByPhone)(phone);
        (0, auth_1.checkOtpRow)(otpRow);
        if (otpRow?.error === 5) {
            //return next(new Error(""));
        }
        if (otpRow?.verifyToken !== token) {
            const otpData = {
                error: 5,
            };
            await (0, authService_1.updateOtp)(otpRow.id, otpData);
            return next((0, error_1.createError)("Invalid token.", 400, errorCode_1.errorCode.invalid));
        }
        //otp is expired
        const isExpired = (0, moment_1.default)().diff(otpRow?.updatedAt, "minutes") > 10;
        if (isExpired) {
            return next((0, error_1.createError)("Your request is expired. Please try again.", 403, errorCode_1.errorCode.requestExpired));
        }
        const salt = await bcrypt_1.default.genSalt(10);
        const hashedPassword = await bcrypt_1.default.hash(password, salt);
        const randToken = "replace_with_random_token";
        const userData = {
            phone,
            password: hashedPassword,
            randToken,
        };
        const newUser = await (0, authService_1.createUser)(userData);
        const accessTokenPayload = { id: newUser.id };
        const refreshTokenPayload = { id: newUser.id, phone: newUser.phone };
        const accessToken = jsonwebtoken_1.default.sign(accessTokenPayload, process.env.ACCESS_TOKEN_SECRET, { expiresIn: 60 * 15 }); // 15 minutes
        const refreshToken = jsonwebtoken_1.default.sign(refreshTokenPayload, process.env.REFRESH_TOKEN_SECRET, { expiresIn: "30d" });
        const userUpdateData = {
            randToken: refreshToken,
        };
        await (0, authService_1.updateUser)(newUser.id, userUpdateData);
        res
            .cookie("accessToken", accessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
            maxAge: 60 * 15 * 1000, // 15 minutes
        })
            .cookie("refreshToken", refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
            maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
        })
            .status(201)
            .json({
            message: "Successfully created an account.",
        });
    },
];
exports.login = [
    (0, express_validator_1.body)("phone", "Invalid Phone number")
        .trim()
        .notEmpty()
        .matches("^[0-9]+$")
        .isLength({ min: 5, max: 12 }),
    (0, express_validator_1.body)("password", "Password must be 8 digits.")
        .trim()
        .notEmpty()
        .matches("^[0-9]+$")
        .isLength({ min: 8, max: 8 }),
    async (req, res, next) => {
        const errors = (0, express_validator_1.validationResult)(req).array({ onlyFirstError: true });
        if (errors.length > 0) {
            // console.log({errors:errors[0].msg})
            return next((0, error_1.createError)(errors[0].msg, 400, errorCode_1.errorCode.invalid));
        }
        const password = req.body.password;
        let phone = req.body.phone;
        if (phone.slice(0, 2) === "09") {
            phone = phone.substring(2, phone.length);
        }
        const user = await (0, authService_1.getUserByPhone)(phone);
        (0, auth_1.checkUserIfNotExist)(user);
        // wrong password over 3 times, freeze account
        if (user?.status === "FREEZE") {
            return next((0, error_1.createError)("Your account is temporarily locked. Please contact us", 401, errorCode_1.errorCode.accountFreeze));
        }
        const isMatchPassword = await bcrypt_1.default.compare(password, user.password);
        if (!isMatchPassword) {
            // ------------ Starting to record wrong times ------------
            const lastRequest = new Date(user.updatedAt).toLocaleDateString();
            const isSameDate = lastRequest == new Date().toLocaleDateString();
            //password wrong but first time today
            if (!isSameDate) {
                const userData = {
                    errorLoginCount: 1,
                };
                await (0, authService_1.updateUser)(user.id, userData);
            }
            else {
                //password wrong and over 2 times today, freeze account
                if (user.errorLoginCount >= 2) {
                    const userData = {
                        status: "FREEZE",
                    };
                    await (0, authService_1.updateUser)(user.id, userData);
                }
                else {
                    //password wrong and less than 3 times today
                    const userData = {
                        errorLoginCount: { increment: 1 },
                    };
                    await (0, authService_1.updateUser)(user.id, userData);
                }
            }
            // ------------ Ending to record wrong times ------------
            return next((0, error_1.createError)(req.t("wrongPassword"), 401, errorCode_1.errorCode.invalid));
        }
        // generate token
        const accessTokenPayload = { id: user.id };
        const refreshTokenPayload = { id: user.id, phone: user.phone };
        const accessToken = jsonwebtoken_1.default.sign(accessTokenPayload, process.env.ACCESS_TOKEN_SECRET, { expiresIn: 60 * 15 }); // 15 minutes
        const refreshToken = jsonwebtoken_1.default.sign(refreshTokenPayload, process.env.REFRESH_TOKEN_SECRET, { expiresIn: "30d" });
        const userUpdateData = {
            errorLoginCount: 0,
            randToken: refreshToken,
        };
        await (0, authService_1.updateUser)(user.id, userUpdateData);
        res
            .cookie("accessToken", accessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
            maxAge: 60 * 15 * 1000, // 15 minutes
        })
            .cookie("refreshToken", refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
            maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
        })
            .status(200)
            .json({
            message: "Successfully logged in",
            userId: user.id,
            // accessToken, // for mobile use
            // refreshToken, //for mobile use
        });
    },
];
const logout = async (req, res, next) => {
    // clear httpOnly cookies
    //update randToken in db to invalidate refresh token
    const refreshToken = req.cookies ? req.cookies.refreshToken : null;
    if (!refreshToken) {
        return next((0, error_1.createError)("You are not authenticated.", 401, errorCode_1.errorCode.unauthenticated));
    }
    let decoded;
    try {
        decoded = jsonwebtoken_1.default.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
    }
    catch (err) {
        return next((0, error_1.createError)("You are not authenticated.", 401, errorCode_1.errorCode.unauthenticated));
    }
    if (isNaN(decoded.id)) {
        return next((0, error_1.createError)("You are not authenticated user.", 401, errorCode_1.errorCode.unauthenticated));
    }
    const user = await (0, authService_1.getUserById)(decoded.id);
    (0, auth_1.checkUserIfNotExist)(user);
    if (user.phone !== decoded.phone) {
        return next((0, error_1.createError)("You are not authenticated.", 401, errorCode_1.errorCode.unauthenticated));
    }
    const userData = {
        randToken: (0, generate_1.generateToken)(),
    };
    await (0, authService_1.updateUser)(user.id, userData);
    res.clearCookie("accessToken", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
    });
    res.clearCookie("refreshToken", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
    });
    res.status(200).json({ message: "Successfully logged out." });
};
exports.logout = logout;
exports.forgotPassword = [
    (0, express_validator_1.body)("phone", "Invalid Phone number")
        .trim()
        .notEmpty()
        .matches("^[0-9]+$")
        .isLength({ min: 5, max: 12 }),
    //.withMessage("Phone number must be between 5 and 12 digits"),
    async (req, res, next) => {
        const errors = (0, express_validator_1.validationResult)(req).array({ onlyFirstError: true });
        if (errors.length > 0) {
            // console.log({errors:errors[0].msg})
            return next((0, error_1.createError)(errors[0].msg, 400, errorCode_1.errorCode.invalid));
        }
        let phone = req.body.phone;
        if (phone.slice(0, 2) === "09") {
            phone = phone.substring(2, phone.length);
        }
        const user = await (0, authService_1.getUserByPhone)(phone);
        (0, auth_1.checkUserIfNotExist)(user);
        const otp = "123456";
        //const otp = generateOtp();
        const salt = await bcrypt_1.default.genSalt(10);
        const hashedOtp = await bcrypt_1.default.hash(otp.toString(), salt);
        const token = (0, generate_1.generateToken)();
        let result;
        const otpRow = await (0, authService_1.getOtpByPhone)(phone);
        const lastOtpRequest = new Date(otpRow.updatedAt).toLocaleDateString();
        const today = new Date().toLocaleDateString();
        const isSameDate = lastOtpRequest === today;
        (0, auth_1.checkOtpErrorIfSameDate)(isSameDate, otpRow.error);
        if (!isSameDate) {
            const otpData = {
                otp: hashedOtp,
                rememberToken: token,
                count: 1,
                error: 0,
            };
            result = await (0, authService_1.updateOtp)(otpRow.id, otpData);
        }
        else {
            if (otpRow.count === 3) {
                return next((0, error_1.createError)("Otp is allowed only 3 times per day.", 405, errorCode_1.errorCode.overLimit));
            }
            else {
                const otpData = {
                    otp: hashedOtp,
                    rememberToken: token,
                    count: { increment: 1 },
                };
                result = await (0, authService_1.updateOtp)(otpRow.id, otpData);
            }
        }
        res.status(200).json({
            message: `We are sending otp to 09${result.phone}`,
            phone: result.phone,
            token: result.rememberToken,
        });
    },
];
exports.verifyOtpForPassword = [
    (0, express_validator_1.body)("phone", "Invalid Phone number")
        .trim()
        .notEmpty()
        .matches("^[0-9]+$")
        .isLength({ min: 5, max: 12 }),
    (0, express_validator_1.body)("otp", "Invalid OTP")
        .trim()
        .notEmpty()
        .matches("^[0-9]+$")
        .isLength({ min: 6, max: 6 }),
    (0, express_validator_1.body)("token", "Invalid Token").trim().notEmpty().escape(),
    async (req, res, next) => {
        const errors = (0, express_validator_1.validationResult)(req).array({ onlyFirstError: true });
        if (errors.length > 0) {
            // console.log({errors:errors[0].msg})
            return next((0, error_1.createError)(errors[0].msg, 400, errorCode_1.errorCode.invalid));
        }
        const { phone, otp, token } = req.body;
        const user = await (0, authService_1.getUserByPhone)(phone);
        (0, auth_1.checkUserIfNotExist)(user);
        const otpRow = await (0, authService_1.getOtpByPhone)(phone);
        const lastOtpVerify = new Date(otpRow.updatedAt).toLocaleDateString();
        const today = new Date().toLocaleDateString();
        const isSameDate = lastOtpVerify === today;
        (0, auth_1.checkOtpErrorIfSameDate)(isSameDate, otpRow.error);
        //token wrong
        if (otpRow?.rememberToken !== token) {
            const otpData = {
                error: 5,
            };
            await (0, authService_1.updateOtp)(otpRow.id, otpData);
            return next((0, error_1.createError)("Invalid token.", 400, errorCode_1.errorCode.invalid));
        }
        //otp is expired
        const isExpired = (0, moment_1.default)().diff(otpRow?.updatedAt, "minutes") > 2;
        if (isExpired) {
            return next((0, error_1.createError)("OTP is expired.", 403, errorCode_1.errorCode.otpExpired));
        }
        const isMatchOtp = await bcrypt_1.default.compare(otp, otpRow.otp);
        // otp wrong
        if (!isMatchOtp) {
            if (!isSameDate) {
                const otpData = {
                    error: 1,
                };
                await (0, authService_1.updateOtp)(otpRow.id, otpData);
            }
            else {
                const otpData = {
                    error: { increment: 1 },
                };
                await (0, authService_1.updateOtp)(otpRow.id, otpData);
            }
            return next((0, error_1.createError)("OTP is invalid.", 401, errorCode_1.errorCode.invalid));
        }
        // all are ok
        const verifyToken = (0, generate_1.generateToken)();
        const otpData = {
            verifyToken,
            error: 0,
            count: 1,
        };
        const result = await (0, authService_1.updateOtp)(otpRow.id, otpData);
        res.status(200).json({
            message: "Otp is verified successfully.",
            phone: result.phone,
            token: result.verifyToken,
        });
    },
];
exports.resetPassword = [
    (0, express_validator_1.body)("phone", "Invalid Phone number")
        .trim()
        .notEmpty()
        .matches("^[0-9]+$")
        .isLength({ min: 5, max: 12 }),
    (0, express_validator_1.body)("password", "Password must be 8 digits.")
        .trim()
        .notEmpty()
        .matches("^[0-9]+$")
        .isLength({ min: 8, max: 8 }),
    (0, express_validator_1.body)("token", "Invalid Token").trim().notEmpty().escape(),
    async (req, res, next) => {
        const errors = (0, express_validator_1.validationResult)(req).array({ onlyFirstError: true });
        if (errors.length > 0) {
            // console.log({errors:errors[0].msg})
            return next((0, error_1.createError)(errors[0].msg, 400, errorCode_1.errorCode.invalid));
        }
        const { phone, password, token } = req.body;
        const user = await (0, authService_1.getUserByPhone)(phone);
        (0, auth_1.checkUserIfNotExist)(user);
        const otpRow = await (0, authService_1.getOtpByPhone)(phone);
        if (otpRow?.error === 5) {
            return next((0, error_1.createError)("This request may be an attack. If not try again tomorrow.", 401, errorCode_1.errorCode.attack));
            //return next(new Error(""));
        }
        if (otpRow?.verifyToken !== token) {
            const otpData = {
                error: 5,
            };
            await (0, authService_1.updateOtp)(otpRow.id, otpData);
            return next((0, error_1.createError)("Invalid token.", 400, errorCode_1.errorCode.invalid));
        }
        //otp is expired
        const isExpired = (0, moment_1.default)().diff(otpRow?.updatedAt, "minutes") > 10;
        if (isExpired) {
            return next((0, error_1.createError)("Your request is expired. Please try again.", 403, errorCode_1.errorCode.requestExpired));
        }
        const salt = await bcrypt_1.default.genSalt(10);
        const hashedPassword = await bcrypt_1.default.hash(password, salt);
        const accessTokenPayload = { id: user.id };
        const refreshTokenPayload = { id: user.id, phone: user.phone };
        const accessToken = jsonwebtoken_1.default.sign(accessTokenPayload, process.env.ACCESS_TOKEN_SECRET, { expiresIn: 60 * 15 }); // 15 minutes
        const refreshToken = jsonwebtoken_1.default.sign(refreshTokenPayload, process.env.REFRESH_TOKEN_SECRET, { expiresIn: "30d" });
        const userUpdateData = {
            password: hashedPassword,
            randToken: refreshToken,
        };
        await (0, authService_1.updateUser)(user.id, userUpdateData);
        res
            .cookie("accessToken", accessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
            maxAge: 60 * 15 * 1000, // 15 minutes
            path: "/",
        })
            .cookie("refreshToken", refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
            maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
            path: "/",
        })
            .status(200)
            .json({
            message: "Successfully reset your password.",
            userId: user.id,
        });
    },
];
// export const verifyOtpForPassword = async (
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) => {
//   res.status(200).json({ message: "verifyOtp" });
// };
//# sourceMappingURL=authController.js.map