"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.maintenance = void 0;
const settingService_1 = require("../services/settingService");
const error_1 = require("../utils/error");
const errorCode_1 = require("../../config/errorCode");
const whiteLists = ["127.0.0.1"];
const maintenance = async (req, res, next) => {
    const ip = req.header("x-forwarded-for") || req.socket.remoteAddress;
    if (whiteLists.includes(ip)) {
        console.log("Allowed ip: ", ip);
        next();
    }
    else {
        console.log("Not Allowed ip: ", ip);
        const setting = await (0, settingService_1.getSettingStatus)("maintenance");
        if (setting?.value === "true") {
            return next((0, error_1.createError)("The server is currently under maintenance. Please try again later.", 503, errorCode_1.errorCode.maintenance));
        }
        next();
    }
};
exports.maintenance = maintenance;
//# sourceMappingURL=maintenance.js.map