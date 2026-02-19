import { Router } from "express";
import { state } from "../services/state.js";

const router = Router();
router.get("/snapshot", (_req, res) => res.json(state));
router.get("/scoreboard", (_req, res) => res.json(state.scoreboard));
router.get("/cross-pairs", (_req, res) => res.json(state.crossPairs));
router.get("/news", (_req, res) => res.json(state.news));
router.get("/calendar", (_req, res) => res.json(state.economicCalendar));
router.get("/risk", (_req, res) => res.json(state.riskSentiment));

export default router;
