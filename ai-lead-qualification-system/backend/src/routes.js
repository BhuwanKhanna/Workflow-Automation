import express from "express";
import {
  createLead,
  getDashboard,
  login,
  signup,
  updateLeadStatus
} from "./controllers.js";
import { asyncHandler, protect } from "./middleware.js";

export const router = express.Router();

router.get("/health", (req, res) => res.json({ ok: true }));
router.post("/auth/signup", asyncHandler(signup));
router.post("/auth/login", asyncHandler(login));
router.post("/leads", asyncHandler(createLead));
router.get("/leads/dashboard", protect, asyncHandler(getDashboard));
router.patch("/leads/:id/status", protect, asyncHandler(updateLeadStatus));
