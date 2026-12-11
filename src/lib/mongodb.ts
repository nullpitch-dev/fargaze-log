import mongoose from 'mongoose';
import { attachDatabasePool } from '@vercel/functions';

const MONGODB_URI = process.env.MONGODB_URI as string;

if (!MONGODB_URI) {
  throw new Error('Please define the MONGODB_URI environment variable');
}

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  var mongoose: MongooseCache;
}

let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

// (§15.21, 11 Dec incident) Which instance this is, for the [db] log lines: the logs then show
// how many instances a burst starts and how many connections each one opens and closes.
const INSTANCE = Math.random().toString(36).slice(2, 8);
let made = 0, closed = 0;

async function connectDB() {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const t0 = Date.now();
    cached.promise = mongoose.connect(MONGODB_URI, {
      autoIndex: true,  // explicit
      // HTTP 500s now and then (Hyoje, 12 Nov): a serverless instance gets few, short-lived
      // requests, so a small pool (Atlas M0 allows 500 connections across all instances), and
      // a clear failure in 8 s instead of hanging until the function times out.
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 8000,
      // (§15.21, 11 Dec incident) An idle connection closes after 5 s, and attachDatabasePool
      // (below) keeps the instance awake that long after its last request so it really
      // closes: on 11 Dec the connections of idle instances stayed open 5–20 minutes and
      // Atlas went over 500. Vercel's helper needs maxIdleTimeMS > 0 and minPoolSize 0 (the
      // default). The driver's monitoring connections are not in the pool: not affected.
      maxIdleTimeMS: 5000,
    }).then((mongoose) => {
      const client = mongoose.connection.getClient();
      attachDatabasePool(client as any);
      // Pool connections only (counted from here on; the first one, made while connecting, isn't).
      client.on('connectionCreated', () => { made++; console.log(`[db] +conn ${INSTANCE} made ${made} closed ${closed}`); });
      client.on('connectionClosed', (e: any) => { closed++; console.log(`[db] -conn ${INSTANCE} made ${made} closed ${closed} (${e?.reason ?? ''})`); });
      console.log(`[db] connect ${INSTANCE} ${Date.now() - t0} ms`);
      return mongoose;
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    // A failed connect was kept and failed every later request on this instance: forget it,
    // so the next request tries again.
    cached.promise = null;
    throw e;
  }
  return cached.conn;
}

export default connectDB;
