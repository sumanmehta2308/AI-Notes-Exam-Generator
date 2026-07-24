import { Queue, QueueEvents } from "bullmq";
import { getRedisConnection } from "../config/redis.js";

export const NOTES_QUEUE_NAME = "notes-generation";

export const notesQueue = new Queue(NOTES_QUEUE_NAME, {
  connection: getRedisConnection(),
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 3000 },
    removeOnComplete: { age: 24 * 60 * 60, count: 5000 },
    removeOnFail: { age: 7 * 24 * 60 * 60, count: 10000 },
  },
});

export const notesQueueEvents = new QueueEvents(NOTES_QUEUE_NAME, {
  connection: getRedisConnection(),
});
