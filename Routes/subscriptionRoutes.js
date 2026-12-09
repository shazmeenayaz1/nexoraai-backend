import express from "express";
import { catalog } from "../Models/subscription.js";
import {
  getSubscription,
  upgradeSubscription,
  cancelSubscription,
} from "../Controllers/subscriptionController.js";
import { protect } from "../Middleware/authMiddleware.js";

const router = express.Router();

router.get("/plans", (_req, res) => res.json({ success: true, plans: catalog }));
router.get("/current", protect, getSubscription);
router.post("/upgrade", protect, upgradeSubscription);
router.post("/cancel", protect, cancelSubscription);

export default router;

