"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authorise = void 0;
const authService_1 = require("../services/authService");
const errorCode_1 = require("../../config/errorCode");
const error_1 = require("../utils/error");
// authorise(true,"ADMIN","AUTHOR") // deny "USER"
// authorise(false,"USER") // allow "ADMIN","AUTHOR"
const authorise = (permission, ...roles) => {
    return async (req, res, next) => {
        const userId = req.userId;
        const user = await (0, authService_1.getUserById)(userId);
        if (!user) {
            return next((0, error_1.createError)("This account has not register.", 401, errorCode_1.errorCode.unauthenticated));
        }
        const result = roles.includes(user.role);
        if (permission && !result) {
            return next((0, error_1.createError)("This action is not allowed.", 401, errorCode_1.errorCode.unauthorised));
        }
        if (!permission && result) {
            return next((0, error_1.createError)("This action is not allowed.", 401, errorCode_1.errorCode.unauthorised));
        }
        req.user = user;
        next();
    };
};
exports.authorise = authorise;
//# sourceMappingURL=authorise.js.map