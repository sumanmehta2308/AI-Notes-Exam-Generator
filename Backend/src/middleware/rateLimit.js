import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";
import { getRedisConnection } from "../config/redis.js";

const createRedisStore = (prefix) => {
  const client = getRedisConnection();
  return new RedisStore({
    prefix: `rl:${prefix}:`,
    sendCommand: (...args) => client.call(...args),
  });
};

export const globalLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  store: createRedisStore("global"),
  message: { success: false, message: "Too many requests. Try again soon." },
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  store: createRedisStore("auth"),
  message: {
    success: false,
    message: "Too many login attempts. Please try again after 15 minutes.",
  },
});

export const generateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  store: createRedisStore("generate"),
  keyGenerator: (req) => req.userId || ipKeyGenerator(req),
  message: {
    success: false,
    message: "Rate limit exceeded. Maximum 10 note generations per minute.",
  },
});
