import { Worker } from "bullmq";
import { redis } from "../../utils/cache";

const cacheWorker = new Worker(
  "cache-invalidation",
  async (jobs) => {
    const { pattern } = jobs.data;
    await invalidateCache(pattern);
  },
  {
    connection: {
      host: process.env.REDIS_HOST || "172.0.0.1",
      port: Number(process.env.REDIS_PORT!) || 6379,
    },
    concurrency: 5, // process 5 jobs in parallel
  },
);

cacheWorker.on("completed", (job) => {
  console.log(`Job with id ${job.id} has been completed`);
});

cacheWorker.on("failed", (job: any, err) => {
  console.log(`Job with id ${job.id} has failed with error: ${err.message}`);
});

const invalidateCache = async (pattern: string) => {
  try {
    const stream = redis.scanStream({
      match: pattern,
      count: 100,
    });
    const pipeline = redis.pipeline();
    let totalKeys = 0;

    stream.on("data", (keys: string[]) => {
      if (keys.length > 0) {
        keys.forEach((key) => {
          pipeline.del(key);
          totalKeys++;
        });
      }
    });

    // Wrap stream events in a Promise
    await new Promise<void>((resolve, reject) => {
      stream.on("end", async () => {
        try {
          if (totalKeys > 0) {
            await pipeline.exec();
            console.log(`Invalidated ${totalKeys} keys`);
          }
          resolve();
        } catch (execError) {
          reject(execError);
        }
      });

      stream.on("error", (error) => {
        reject(error);
      });
    });
  } catch (error) {
    console.error("Cache Invalidation error: ", error);
    throw error;
  }
};
