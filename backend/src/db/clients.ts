import { Pool } from "pg";
import Redis from "ioredis";
import { env } from "../config/env.js";

export const pgPool = env.postgresUrl ? new Pool({ connectionString: env.postgresUrl }) : null;
export const redis = env.redisUrl ? new Redis(env.redisUrl) : null;
