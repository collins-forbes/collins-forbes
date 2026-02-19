"use client";

import { useEffect, useMemo, useState } from "react";
import { socket } from "../lib/socket";
import { Snapshot } from "../lib/types";

const nav = {
  MARKETS: ["Dashboard", "Economic Calendar", "News Feed", "Top Movers"],
  ANALYTICS: ["Master Scoreboard", "Cross Pairs", "Intrinsic Currency Analysis", "Risk Sentiment"],
  ACCOUNT: ["Favorites", "Settings"],
};

export default function Dashboard() {
  const [view, setView] = useState<"heatmap" | "table">("heatmap");
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080"}/terminal/snapshot`)
      .then((res) => res.json())
      .then(setSnapshot);

    socket.on("terminal:update", (payload) => {
      if (payload?.payload) setSnapshot(payload.payload);
      else setSnapshot(payload);
    });
    return () => {
      socket.off("terminal:update");
    };
  }, []);

  const crossPairs = useMemo(() => (snapshot?.crossPairs || []).filter((p) => p.pair.includes(search.toUpperCase())), [snapshot, search]);
  const macroUpdated = snapshot?.lastUpdated?.macro;
  const newsUpdated = snapshot?.lastUpdated?.news;
  const calendarUpdated = snapshot?.lastUpdated?.calendar;

  return (
    <div className="min-h-screen grid grid-cols-[260px_1fr]">
      <aside className="bg-white border-r border-slate-200 p-5">
        <h1 className="font-bold text-lg tracking-wide">FOREX FUNDAMENTALS</h1>
        {Object.entries(nav).map(([section, items]) => (
          <div key={section} className="mt-6">
            <p className="text-xs text-slate-500 font-semibold">{section}</p>
            <ul className="mt-2 space-y-1 text-sm">
              {items.map((item) => (
                <li key={item} className="px-2 py-1 rounded-md hover:bg-slate-100 cursor-default">{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </aside>

      <main className="p-5 space-y-4">
        <div className="card overflow-hidden whitespace-nowrap">
          <div className="animate-pulse text-sm">{(snapshot?.news || []).slice(0, 8).map((n) => `${n.source}: ${n.title}`).join(" • ") || "Connecting to verified news wires..."} <span className="text-xs text-slate-500">(Updated: {newsUpdated ? new Date(newsUpdated).toLocaleTimeString() : "--"})</span></div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <section className="card col-span-2">
            <div className="flex justify-between items-center mb-3">
              <div><h2 className="font-semibold">Master Scoreboard</h2><p className="text-xs text-slate-500">Last updated: {macroUpdated ? new Date(macroUpdated).toLocaleTimeString() : "--"}</p></div>
              <div className="flex gap-2">
                <button className="px-3 py-1 border rounded-md" onClick={() => setView("heatmap")}>Heatmap</button>
                <button className="px-3 py-1 border rounded-md" onClick={() => setView("table")}>Table</button>
              </div>
            </div>
            {view === "heatmap" ? (
              <div className="grid grid-cols-4 gap-2">
                {(snapshot?.scoreboard || []).map((row) => (
                  <div key={row.currency} className="rounded-md p-3 text-center text-sm text-white" style={{ backgroundColor: row.score > 0 ? `rgba(16,185,129,${Math.min(0.9, Math.abs(row.score) / 100 + 0.2)})` : `rgba(239,68,68,${Math.min(0.9, Math.abs(row.score) / 100 + 0.2)})` }}>
                    <div>{row.currency}</div>
                    <div className="font-bold">{row.score}</div>
                  </div>
                ))}
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead><tr className="text-left"><th>Currency</th><th>Score</th><th>Bias</th><th>Change</th><th>Last Updated</th></tr></thead>
                <tbody>{(snapshot?.scoreboard || []).map((row) => <tr key={row.currency}><td>{row.currency}</td><td>{row.score}</td><td>{row.bias}</td><td>{row.change}</td><td>{new Date(row.lastUpdated).toLocaleTimeString()}</td></tr>)}</tbody>
              </table>
            )}
          </section>

          <section className="card">
            <h2 className="font-semibold">Risk Sentiment</h2>
            <p className="text-xs text-slate-500">Last updated: {macroUpdated ? new Date(macroUpdated).toLocaleTimeString() : "--"}</p>
            <p className="text-3xl font-bold mt-2">{snapshot?.riskSentiment?.score ?? "--"}</p>
            <p>{snapshot?.riskSentiment?.classification || "Loading"}</p>
            <p className="text-xs mt-2">Safe/Risk Buckets: {(snapshot?.riskSentiment?.highlights || []).join(", ")}</p>
          </section>

          <section className="card col-span-2">
            <div className="flex justify-between items-center">
              <div><h2 className="font-semibold">Cross Pairs</h2><p className="text-xs text-slate-500">Last updated: {macroUpdated ? new Date(macroUpdated).toLocaleTimeString() : "--"}</p></div>
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search pair" className="border rounded px-2 py-1" />
            </div>
            <div className="max-h-72 overflow-auto mt-2 text-sm space-y-2">
              {crossPairs.map((p) => (
                <div className="border rounded-lg p-2" key={p.pair}>
                  <div className="flex justify-between"><strong>{p.pair}</strong><span>{p.bias} ({p.confidence}%)</span></div>
                  <div className="text-xs">Diff: {p.strengthDifferential}</div>
                  <ul className="list-disc pl-4 text-xs">{p.explanation.map((e: string) => <li key={e}>{e}</li>)}</ul>
                </div>
              ))}
            </div>
          </section>

          <section className="card">
            <h2 className="font-semibold">Top Movers</h2>
            <p className="text-xs text-slate-500">Last updated: {macroUpdated ? new Date(macroUpdated).toLocaleTimeString() : "--"}</p>
            <ul className="text-sm mt-2 space-y-1">
              {(snapshot?.topMovers || []).slice(0, 10).map((m) => <li key={m.pair}>{m.pair} {m.direction} {m.changePct}</li>)}
            </ul>
          </section>

          <section className="card col-span-3">
            <h2 className="font-semibold">Economic Calendar</h2>
            <p className="text-xs text-slate-500">Last updated: {calendarUpdated ? new Date(calendarUpdated).toLocaleTimeString() : "--"}</p>
            <div className="grid grid-cols-5 gap-2 text-xs mt-2">
              {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map((day) => (
                <div key={day} className="border rounded-lg p-2">
                  <p className="font-semibold mb-1">{day}</p>
                  {(snapshot?.economicCalendar || []).filter((e) => new Date(e.Date).toLocaleDateString("en-US", { weekday: "long" }) === day).slice(0, 8).map((e) => (
                    <div key={`${e.CalendarId}-${e.Date}`} className="mb-1">
                      <p>{new Date(e.Date).toLocaleTimeString()} {e.Country} {e.Event}</p>
                      <p>F:{e.Forecast} P:{e.Previous} A:{e.Actual} ({e.Importance})</p>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
