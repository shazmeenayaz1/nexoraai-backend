import express from "express";
import {
  getActivity,
  getFiles,
  getAdminProfile,
  getOverview,
  getSubscriptions,
  getUsers,
} from "../Controllers/adminController.js";
import { authorize, protect } from "../Middleware/authMiddleware.js";

const router = express.Router();

router.get("/me", protect, authorize("admin"), getAdminProfile);
router.get("/users", protect, authorize("admin"), getUsers);
router.get("/overview", protect, authorize("admin"), getOverview);
router.get("/subscriptions", protect, authorize("admin"), getSubscriptions);
router.get("/files", protect, authorize("admin"), getFiles);
router.get("/activity", protect, authorize("admin"), getActivity);

export default router;
