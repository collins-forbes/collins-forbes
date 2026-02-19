# FOREX FUNDAMENTALS

Institutional-grade forex macroeconomic intelligence terminal with live auto-updating modules.

## Stack
- Frontend: Next.js + TailwindCSS + Socket.IO client
- Backend: Node.js + Express + PostgreSQL + Redis + cron + Socket.IO

## Real data providers
- Trading Economics Calendar API (economic releases)
- NewsAPI with Reuters/Bloomberg/CNBC/BBC/FT domain filters
- Frankfurter FX rates
- Yahoo Finance quote feed (VIX, DXY, SPX, US10Y, Gold, Oil)

## Run it live (Docker)
1. Export required provider keys:
   ```bash
   export TRADING_ECONOMICS_KEY=your_key
   export NEWS_API_KEY=your_key
   ```
2. Start the full stack:
   ```bash
   docker compose up --build
   ```
3. Open the terminal UI:
   ```text
   http://localhost:3000
   ```

## Run locally (without Docker)
1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure env:
   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env.local
   ```
3. Apply DB schema:
   ```bash
   psql "$POSTGRES_URL" -f backend/schema.sql
   ```
4. Run both apps:
   ```bash
   npm run dev
   ```

## Update intervals
- Every 5 minutes: scoreboard, cross-pairs, intrinsic, risk sentiment, top movers
- Every 15 minutes: news feed polling
- Every minute: economic calendar monitoring

All cards expose last-updated timestamps through backend state.
