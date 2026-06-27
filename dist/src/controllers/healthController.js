"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.healthCheck = void 0;
const healthCheck = (req, res, next) => {
    res.status(200).json({
        message: "hello we are ready for sending response",
        userId: req.userId,
    });
};
exports.healthCheck = healthCheck;
//# sourceMappingURL=healthController.js.map