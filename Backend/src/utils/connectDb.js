import mongoose from "mongoose";

const connectDb = async () => {
  if (!process.env.MONGODB_URL) {
    throw new Error("MONGODB_URL environment variable is missing.");
  }

  mongoose.set("strictQuery", true);

  // Monitor connection events for better observability in Docker
  mongoose.connection.on("connected", () =>
    console.log("MongoDB connected successfully")
  );
  mongoose.connection.on("error", (err) =>
    console.error("MongoDB connection error:", err)
  );
  mongoose.connection.on("disconnected", () =>
    console.warn("MongoDB disconnected.")
  );

  try {
    await mongoose.connect(process.env.MONGODB_URL, {
      dbName: process.env.DB_NAME,
      minPoolSize: Number(process.env.MONGO_MIN_POOL_SIZE || 5),
      maxPoolSize: Number(process.env.MONGO_MAX_POOL_SIZE || 50),
      serverSelectionTimeoutMS: 5000,
    });
  } catch (error) {
    console.error("Initial MongoDB connection failed:", error);
    process.exit(1); // Fail fast so the container can restart
  }
};

export default connectDb;
