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

## Quick start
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
