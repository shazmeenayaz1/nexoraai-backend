import express from "express";
import {
  getSubscription,
  upgradeSubscription,
  cancelSubscription,
} from "../Controllers/subscriptionController.js";
import { protect } from "../Middleware/authMiddleware.js";

const router = express.Router();

router.get("/current", protect, getSubscription);
router.post("/upgrade", protect, upgradeSubscription);
router.post("/cancel", protect, cancelSubscription);

export default router;

