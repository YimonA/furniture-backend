import { Queue } from "bullmq";
import "dotenv/config";

const ImageQueue = new Queue("imageQueue", {
  connection: {
    host: process.env.REDIS_HOST || "172.0.0.1",
    port: Number(process.env.REDIS_PORT!) || 6379,
    // password:process.env.REDIS_PASSWORD
  },
}); // channel of redis server

export default ImageQueue;
