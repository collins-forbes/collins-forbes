export type Currency = "USD" | "EUR" | "GBP" | "JPY" | "AUD" | "CAD" | "CHF" | "NZD";

export interface CurrencyScore {
  currency: Currency;
  score: number;
  bias: "Bullish" | "Bearish" | "Neutral";
  change: number;
  lastUpdated: string;
  factors: Record<string, number>;
}

export interface CrossPair {
  pair: string;
  base: Currency;
  quote: Currency;
  strengthDifferential: number;
  bias: "Bullish" | "Bearish" | "Neutral";
  confidence: number;
  explanation: string[];
  lastUpdated: string;
}

export interface NewsItem {
  source: string;
  title: string;
  url: string;
  publishedAt: string;
  currency: Currency | "MULTI";
  impact: "High" | "Medium" | "Low";
  explanation: string;
}
