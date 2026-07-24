import IORedis from "ioredis";

let redisConnection;

export const getRedisConnection = () => {
  if (!process.env.REDIS_URL) {
    throw new Error("REDIS_URL environment variable is missing.");
  }

  if (!redisConnection) {
    redisConnection = new IORedis(process.env.REDIS_URL, {
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
      tls: process.env.REDIS_TLS === "true" ? {} : undefined,
      retryStrategy(times) {
        // Exponential backoff for scalable reconnects
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
    });

    redisConnection.on("error", (err) => {
      console.error("Redis Connection Error:", err);
    });

    redisConnection.on("connect", () => {
      console.log("Successfully connected to Redis.");
    });
  }

  return redisConnection;
};

export const closeRedisConnection = async () => {
  if (redisConnection) {
    await redisConnection.quit();
    redisConnection = null;
  }
};
