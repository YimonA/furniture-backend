"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const bullmq_1 = require("bullmq");
const sharp_1 = __importDefault(require("sharp"));
const path_1 = __importDefault(require("path"));
require("dotenv/config");
// create a worker to process the jobs in the imageQueue
const imageWorker = new bullmq_1.Worker("imageQueue", async (job) => {
    const { filePath, fileName, width, height, quality } = job.data;
    const optimizeImgPath = path_1.default.join(__dirname, "../../..", "/uploads/optimize", fileName);
    await (0, sharp_1.default)(filePath)
        .resize(width, height)
        .webp({ quality: quality })
        .toFile(optimizeImgPath);
}, {
    connection: {
        host: process.env.REDIS_HOST || "172.0.0.1",
        port: Number(process.env.REDIS_PORT) || 6379,
    },
});
imageWorker.on("completed", (job) => {
    console.log(`Job with id ${job.id} has been completed`);
});
imageWorker.on("failed", (job, err) => {
    console.log(`Job with id ${job.id} has failed with error: ${err.message}`);
});
//# sourceMappingURL=imageWorker.js.map