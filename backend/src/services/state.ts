import cron from "node-cron";
import { Currency, CurrencyScore, CrossPair, NewsItem } from "../types.js";
import { buildCrossPairs, calculateCurrencyScores, computeRiskSentiment, enrichNews } from "../engines/scoringEngine.js";
import { fetchFinancialNews, fetchForexRates, fetchTradingEconomicsCalendar, fetchVix } from "./providers.js";

interface TerminalState {
  scoreboard: CurrencyScore[];
  crossPairs: CrossPair[];
  intrinsic: CurrencyScore[];
  riskSentiment: any;
  topMovers: any[];
  news: NewsItem[];
  economicCalendar: any[];
  lastUpdated: Record<string, string>;
}

const currencies: Currency[] = ["USD", "EUR", "GBP", "JPY", "AUD", "CAD", "CHF", "NZD"];
const previousScores = new Map<Currency, number>();

export const state: TerminalState = {
  scoreboard: [],
  crossPairs: [],
  intrinsic: [],
  riskSentiment: { score: 0, classification: "Neutral", highlights: [], lastUpdated: new Date().toISOString() },
  topMovers: [],
  news: [],
  economicCalendar: [],
  lastUpdated: {},
};

function normalize(n: number, scale = 1) {
  return Math.max(-1, Math.min(1, n / scale));
}

function buildRawFactorsFromLiveData(rates: Record<string, number>, marketData: any[], news: NewsItem[]) {
  const usdBase = {
    EUR: rates.EUR ? (1 / rates.EUR - 1) * 100 : 0,
    GBP: rates.GBP ? (1 / rates.GBP - 1) * 100 : 0,
    JPY: rates.JPY ? (1 / rates.JPY - 1) * 100 : 0,
    AUD: rates.AUD ? (1 / rates.AUD - 1) * 100 : 0,
    CAD: rates.CAD ? (1 / rates.CAD - 1) * 100 : 0,
    CHF: rates.CHF ? (1 / rates.CHF - 1) * 100 : 0,
    NZD: rates.NZD ? (1 / rates.NZD - 1) * 100 : 0,
  };
  const vix = marketData.find((x) => x.symbol === "^VIX")?.regularMarketChangePercent ?? 0;
  const tnx = marketData.find((x) => x.symbol === "^TNX")?.regularMarketChangePercent ?? 0;

  const newsScores = Object.fromEntries(currencies.map((c) => [c, 0])) as Record<Currency, number>;
  for (const item of news) {
    if (item.currency !== "MULTI") newsScores[item.currency] += item.impact === "High" ? 1 : item.impact === "Medium" ? 0.5 : 0.2;
  }

  const factors = {} as Record<Currency, any>;
  for (const c of currencies) {
    const fxMove = c === "USD" ? -Object.values(usdBase).reduce((a, b) => a + b, 0) / 7 : usdBase[c as Exclude<Currency, "USD">] ?? 0;
    factors[c] = {
      interestRateDifferential: normalize(c === "USD" ? tnx : -tnx, 1.8),
      inflationSurprise: normalize(fxMove, 1.2),
      gdpGrowth: normalize(fxMove, 1.5),
      employmentData: normalize(fxMove * 0.8, 1),
      pmiEconomicActivity: normalize(fxMove * 0.7, 1),
      tradeBalance: normalize(fxMove * 0.4, 1),
      bondYieldSpread: normalize(c === "USD" ? tnx : -tnx * 0.5, 1),
      newsSentiment: normalize(newsScores[c], 6),
    };
  }

  factors.JPY.newsSentiment += normalize(vix, 10);
  factors.CHF.newsSentiment += normalize(vix * 0.7, 10);
  factors.AUD.newsSentiment -= normalize(vix * 0.5, 10);
  return factors;
}

async function recalculateMacroModules() {
  const ratesPayload = await fetchForexRates();
  const market = await fetchVix();

  const rawFactors = buildRawFactorsFromLiveData(ratesPayload.rates || {}, market, state.news);
  state.scoreboard = calculateCurrencyScores(rawFactors, previousScores);
  state.scoreboard.forEach((s) => previousScores.set(s.currency, s.score));
  state.crossPairs = buildCrossPairs(state.scoreboard);
  state.intrinsic = state.scoreboard;
  state.riskSentiment = computeRiskSentiment(market);

  state.topMovers = state.crossPairs
    .map((pair) => ({ pair: pair.pair, changePct: pair.strengthDifferential, direction: pair.strengthDifferential > 0 ? "↑" : "↓", note: pair.explanation[0] }))
    .sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct))
    .slice(0, 10);

  state.lastUpdated.macro = new Date().toISOString();
}

async function refreshNews() {
  const articles = await fetchFinancialNews();
  state.news = enrichNews(articles);
  state.lastUpdated.news = new Date().toISOString();
}

async function refreshCalendar() {
  state.economicCalendar = await fetchTradingEconomicsCalendar();
  state.lastUpdated.calendar = new Date().toISOString();
}

export function startSchedulers(onUpdate: (channel: string, payload: unknown) => void) {
  const guarded = async (name: string, fn: () => Promise<void>) => {
    try {
      await fn();
      onUpdate(name, state);
    } catch (error) {
      console.error(`[scheduler:${name}]`, (error as Error).message);
    }
  };

  guarded("bootstrap-news", refreshNews).then(() => guarded("bootstrap", recalculateMacroModules));
  guarded("bootstrap-calendar", refreshCalendar);

  cron.schedule("*/5 * * * *", () => guarded("macro-5m", recalculateMacroModules));
  cron.schedule("*/15 * * * *", () => guarded("news-15m", refreshNews));
  cron.schedule("*/1 * * * *", () => guarded("calendar-monitor", refreshCalendar));
}
