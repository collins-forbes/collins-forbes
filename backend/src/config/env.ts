import dotenv from "dotenv";

dotenv.config();

const required = ["JWT_SECRET"] as const;
for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

export const env = {
  port: Number(process.env.PORT || 8080),
  jwtSecret: process.env.JWT_SECRET as string,
  postgresUrl: process.env.POSTGRES_URL || "",
  redisUrl: process.env.REDIS_URL || "",
  frontendOrigin: process.env.FRONTEND_ORIGIN || "http://localhost:3000",
  tradingEconomicsKey: process.env.TRADING_ECONOMICS_KEY || "",
  newsApiKey: process.env.NEWS_API_KEY || "",
  alphaVantageKey: process.env.ALPHA_VANTAGE_KEY || "",
  fredApiKey: process.env.FRED_API_KEY || "",
};
