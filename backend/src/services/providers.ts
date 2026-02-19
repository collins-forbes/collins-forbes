import axios from "axios";
import { env } from "../config/env.js";

export const providerHealth = {
  tradingEconomics: () => Boolean(env.tradingEconomicsKey),
  newsApi: () => Boolean(env.newsApiKey),
  alphaVantage: () => Boolean(env.alphaVantageKey),
  fred: () => Boolean(env.fredApiKey),
};

export async function fetchTradingEconomicsCalendar() {
  if (!env.tradingEconomicsKey) {
    throw new Error("TRADING_ECONOMICS_KEY not configured");
  }
  const url = `https://api.tradingeconomics.com/calendar?c=${env.tradingEconomicsKey}&f=json`;
  const { data } = await axios.get(url, { timeout: 15000 });
  return data;
}

export async function fetchForexRates() {
  const { data } = await axios.get("https://api.frankfurter.app/latest?from=USD", { timeout: 15000 });
  return data;
}

export async function fetchVix() {
  const { data } = await axios.get("https://query1.finance.yahoo.com/v7/finance/quote?symbols=%5EVIX,DX-Y.NYB,GC%3DF,CL%3DF,%5EGSPC,%5ETNX", { timeout: 15000 });
  return data.quoteResponse.result;
}

export async function fetchFinancialNews() {
  if (!env.newsApiKey) {
    throw new Error("NEWS_API_KEY not configured");
  }
  const { data } = await axios.get("https://newsapi.org/v2/everything", {
    params: {
      q: "forex OR central bank OR inflation OR GDP",
      sortBy: "publishedAt",
      language: "en",
      pageSize: 30,
      apiKey: env.newsApiKey,
      domains: "reuters.com,bloomberg.com,cnbc.com,bbc.com,ft.com",
    },
    timeout: 15000,
  });
  return data.articles;
}
