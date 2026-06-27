import { Worker } from "bullmq";
import sharp from "sharp";
import path from "path";
import "dotenv/config";

// create a worker to process the jobs in the imageQueue
const imageWorker = new Worker(
  "imageQueue",
  async (job) => {
    const { filePath, fileName, width, height, quality } = job.data;
    const optimizeImgPath = path.join(
      __dirname,
      "../../..",
      "/uploads/optimize",
      fileName,
    );
    await sharp(filePath)
      .resize(width, height)
      .webp({ quality: quality })
      .toFile(optimizeImgPath);
  },
  {
    connection: {
      host: process.env.REDIS_HOST || "172.0.0.1",
      port: Number(process.env.REDIS_PORT!) || 6379,
    },
  },
);

imageWorker.on("completed", (job) => {
  console.log(`Job with id ${job.id} has been completed`);
});

imageWorker.on("failed", (job: any, err) => {
  console.log(`Job with id ${job.id} has failed with error: ${err.message}`);
});
