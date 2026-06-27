import { Queue } from "bullmq";
import "dotenv/config";

const cacheQueue = new Queue("cache-invalidation", {
  connection: {
    host: process.env.REDIS_HOST || "172.0.0.1",
    port: Number(process.env.REDIS_PORT!) || 6379,
    // password:process.env.REDIS_PASSWORD
  },
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 1000,
    },
    removeOnComplete: true,
    removeOnFail: 1000,
  },
}); // channel of redis server

export default cacheQueue;
