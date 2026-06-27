"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkUserIfNotExist = exports.checkOtpRow = exports.checkOtpErrorIfSameDate = exports.checkUserExits = void 0;
const errorCode_1 = require("../../config/errorCode");
const checkUserExits = (user) => {
    if (user) {
        const error = new Error("This phone number is already registered.");
        error.status = 409;
        error.code = errorCode_1.errorCode.userExist;
        throw error;
    }
};
exports.checkUserExits = checkUserExits;
const checkOtpErrorIfSameDate = (isSameDate, errorCount) => {
    if (isSameDate && errorCount === 5) {
        const error = new Error("Otp wrong 5 times today. Please try again tomorrow.");
        error.status = 401;
        error.code = errorCode_1.errorCode.overLimit;
        throw error;
    }
};
exports.checkOtpErrorIfSameDate = checkOtpErrorIfSameDate;
const checkOtpRow = (otpRow) => {
    if (!otpRow) {
        const error = new Error("Phone number is invalid.");
        error.status = 400;
        error.code = errorCode_1.errorCode.invalid;
        throw error;
    }
};
exports.checkOtpRow = checkOtpRow;
const checkUserIfNotExist = (user) => {
    if (!user) {
        const error = new Error("Phone number has not registered.");
        error.status = 401;
        error.code = errorCode_1.errorCode.unauthenticated;
        throw error;
    }
};
exports.checkUserIfNotExist = checkUserIfNotExist;
//# sourceMappingURL=auth.js.map