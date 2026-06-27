"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const bullmq_1 = require("bullmq");
require("dotenv/config");
const ImageQueue = new bullmq_1.Queue("imageQueue", { connection: {
        host: process.env.REDIS_HOST || "172.0.0.1",
        port: Number(process.env.REDIS_PORT) || 6379,
        // password:process.env.REDIS_PASSWORD
    } }); // channel of redis server
exports.default = ImageQueue;
//# sourceMappingURL=imageQueue.js.map