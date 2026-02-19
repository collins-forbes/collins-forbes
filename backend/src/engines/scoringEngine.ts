import { Currency, CurrencyScore, CrossPair, NewsItem } from "../types.js";

const CURRENCIES: Currency[] = ["USD", "EUR", "GBP", "JPY", "AUD", "CAD", "CHF", "NZD"];

const WEIGHTS = {
  interestRateDifferential: 0.3,
  inflationSurprise: 0.15,
  gdpGrowth: 0.15,
  employmentData: 0.1,
  pmiEconomicActivity: 0.1,
  tradeBalance: 0.05,
  bondYieldSpread: 0.1,
  newsSentiment: 0.05,
};

function biasFromScore(score: number): "Bullish" | "Bearish" | "Neutral" {
  if (score > 15) return "Bullish";
  if (score < -15) return "Bearish";
  return "Neutral";
}

export function calculateCurrencyScores(rawFactors: Record<Currency, Record<keyof typeof WEIGHTS, number>>, previous: Map<Currency, number>): CurrencyScore[] {
  const now = new Date().toISOString();
  return CURRENCIES.map((currency) => {
    const factors = rawFactors[currency];
    const weighted = Object.entries(WEIGHTS).reduce((acc, [k, w]) => acc + factors[k as keyof typeof WEIGHTS] * w, 0);
    const score = Math.max(-100, Math.min(100, Number((weighted * 100).toFixed(2))));
    const prev = previous.get(currency) ?? score;
    return {
      currency,
      score,
      bias: biasFromScore(score),
      change: Number((score - prev).toFixed(2)),
      lastUpdated: now,
      factors,
    };
  });
}

export function buildCrossPairs(scores: CurrencyScore[]): CrossPair[] {
  const map = new Map(scores.map((s) => [s.currency, s]));
  const pairs: CrossPair[] = [];
  for (const base of CURRENCIES) {
    for (const quote of CURRENCIES) {
      if (base === quote) continue;
      const diff = (map.get(base)?.score ?? 0) - (map.get(quote)?.score ?? 0);
      const confidence = Math.min(100, Math.abs(diff));
      pairs.push({
        pair: `${base}/${quote}`,
        base,
        quote,
        strengthDifferential: Number(diff.toFixed(2)),
        bias: biasFromScore(diff),
        confidence: Number(confidence.toFixed(2)),
        explanation: [
          `${base} composite score ${(map.get(base)?.score ?? 0).toFixed(2)} vs ${quote} ${(map.get(quote)?.score ?? 0).toFixed(2)}.`,
          `Strength differential ${diff.toFixed(2)} drives ${biasFromScore(diff)} directional bias.`,
          `Confidence scales with dispersion and currently reads ${confidence.toFixed(2)}.`,
        ],
        lastUpdated: new Date().toISOString(),
      });
    }
  }
  return pairs;
}

export function enrichNews(articles: any[]): NewsItem[] {
  const currencies: Currency[] = CURRENCIES;
  return articles.map((article) => {
    const text = `${article.title || ""} ${article.description || ""}`.toUpperCase();
    const matched = currencies.find((c) => text.includes(c));
    const impact: NewsItem["impact"] = /CPI|NFP|RATE|FOMC|ECB|BOE|BOJ/.test(text) ? "High" : /PMI|GDP|INFLATION|YIELD/.test(text) ? "Medium" : "Low";
    return {
      source: article.source?.name || "Unknown",
      title: article.title,
      url: article.url,
      publishedAt: article.publishedAt,
      currency: matched || "MULTI",
      impact,
      explanation: `${impact} macro relevance detected from verified source flow; monitor correlated FX pairs for repricing.`,
    };
  });
}

export function computeRiskSentiment(marketData: any[]): { score: number; classification: string; highlights: string[]; lastUpdated: string } {
  const read = (symbol: string) => marketData.find((x) => x.symbol === symbol)?.regularMarketChangePercent ?? 0;
  const vix = read("^VIX");
  const spx = read("^GSPC");
  const dxy = read("DX-Y.NYB");
  const gold = read("GC=F");
  const oil = read("CL=F");
  const us10y = read("^TNX");
  const score = Math.max(-100, Math.min(100, Number((spx * 12 - vix * 6 - dxy * 4 - gold * 2 + oil * 1 + us10y * 2).toFixed(2))));
  const classification = score > 20 ? "Risk-On" : score < -20 ? "Risk-Off" : "Neutral";
  const highlights = classification === "Risk-On" ? ["AUD", "NZD", "CAD"] : classification === "Risk-Off" ? ["USD", "JPY", "CHF"] : ["Balanced allocations"];
  return { score, classification, highlights, lastUpdated: new Date().toISOString() };
}
