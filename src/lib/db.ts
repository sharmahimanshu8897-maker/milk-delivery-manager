import mongoose from "mongoose";
import { env } from "@/lib/env";

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

const globalForMongoose = globalThis as unknown as {
  __mongooseCache?: MongooseCache;
};

const cache: MongooseCache =
  globalForMongoose.__mongooseCache || (globalForMongoose.__mongooseCache = {
    conn: null,
    promise: null,
  });

export async function connectToDb() {
  if (cache.conn) return cache.conn;

  if (!cache.promise) {
    const options: mongoose.ConnectOptions = {
      bufferCommands: false,
    };

    // Fail fast in development so the UI doesn't sit on "Loading..." for ~30s.
    if (process.env.NODE_ENV === "development") {
      options.serverSelectionTimeoutMS = 3000;
    }

    cache.promise = mongoose.connect(env.MONGODB_URI, options);
  }

  try {
    cache.conn = await cache.promise;
    return cache.conn;
  } catch (err) {
    // If the first connect attempt fails, allow subsequent requests to retry.
    cache.promise = null;
    cache.conn = null;
    throw err;
  }
}
