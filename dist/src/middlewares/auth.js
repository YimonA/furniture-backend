"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.auth = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const errorCode_1 = require("../../config/errorCode");
const authService_1 = require("../services/authService");
const error_1 = require("../utils/error");
const auth = (req, res, next) => {
    const platform = req.headers["x-platform"];
    if (platform === "mobile") {
        const accessTokenMobile = req.headers.authorization?.split(" ")[1];
        console.log("Request from mobile", accessTokenMobile);
    }
    else {
        console.log("Request from web.");
    }
    const accessToken = req.cookies ? req.cookies.accessToken : null;
    const refreshToken = req.cookies ? req.cookies.refreshToken : null;
    if (!refreshToken) {
        return next((0, error_1.createError)("You are not authenticated.", 401, errorCode_1.errorCode.unauthenticated));
    }
    const generateNewTokens = async () => {
        let decoded;
        try {
            decoded = jsonwebtoken_1.default.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
        }
        catch (error) {
            return next((0, error_1.createError)("You are not authenticated.", 401, errorCode_1.errorCode.unauthenticated));
        }
        if (isNaN(decoded.id)) {
            return next((0, error_1.createError)("You are not authenticated.", 401, errorCode_1.errorCode.unauthenticated));
        }
        const user = await (0, authService_1.getUserById)(decoded.id);
        if (!user) {
            return next((0, error_1.createError)("This account has not registered.", 401, errorCode_1.errorCode.unauthenticated));
        }
        if (user.phone !== decoded.phone) {
            return next((0, error_1.createError)("You are not authenticated user.", 401, errorCode_1.errorCode.unauthenticated));
        }
        if (user.randToken !== refreshToken) {
            return next((0, error_1.createError)("You are not authenticated.", 401, errorCode_1.errorCode.unauthenticated));
        }
        const accessTokenPayload = { id: user.id };
        const refreshTokenPayload = { id: user.id, phone: user.phone };
        const newAccessToken = jsonwebtoken_1.default.sign(accessTokenPayload, process.env.ACCESS_TOKEN_SECRET, { expiresIn: 60 * 15 }); // 15 minutes
        const newRefreshToken = jsonwebtoken_1.default.sign(refreshTokenPayload, process.env.REFRESH_TOKEN_SECRET, { expiresIn: "30d" });
        const userUpdateData = {
            randToken: newRefreshToken,
        };
        await (0, authService_1.updateUser)(user.id, userUpdateData);
        res
            .cookie("accessToken", newAccessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
            maxAge: 60 * 15 * 1000, // 15 minutes
        })
            .cookie("refreshToken", newRefreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
            maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
        });
        req.userId = user.id;
        next();
    };
    if (!accessToken) {
        generateNewTokens(); // await generateNewTokens()
        // const err: any = new Error("Access Token has expired.");
        // err.status = 401;
        // err.code = errorCode.accessTokenExpired;
        // return next(err);
    }
    else {
        let decoded;
        try {
            decoded = jsonwebtoken_1.default.verify(accessToken, process.env.ACCESS_TOKEN_SECRET);
            if (isNaN(decoded.id)) {
                return next((0, error_1.createError)("You are not authenticated user.", 401, errorCode_1.errorCode.unauthenticated));
            }
            req.userId = decoded.id;
            next();
        }
        catch (error) {
            let err;
            if (error.name === "TokenExpiredError") {
                generateNewTokens(); // await generateNewTokens()
                // err = new Error("Access Token is expired.");
                // err.status = 401;
                // err.code = errorCode.accessTokenExpired;
            }
            else {
                return next((0, error_1.createError)("Access Token is invalid.", 400, errorCode_1.errorCode.attack));
            }
        }
    }
};
exports.auth = auth;
//# sourceMappingURL=auth.js.map