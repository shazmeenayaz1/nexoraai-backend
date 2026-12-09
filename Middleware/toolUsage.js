import ToolUsage from "../Models/toolUsage.js";
import { protect } from "./authMiddleware.js";

export async function recordUsage(user, tool) {
  const day = new Date().toISOString().slice(0, 10);
  const _id = `${user}:${tool}:${day}`;
  try {
    await ToolUsage.updateOne({ _id }, {
      $setOnInsert: { user, tool, day },
      $inc: { requests: 1 },
    }, { upsert: true });
  } catch (error) {
    if (error.code !== 11000) throw error;
    await ToolUsage.updateOne({ _id }, { $inc: { requests: 1 } });
  }
}

export function trackTool(tool) {
  return (req, res, next) => {
    if (!req.headers.authorization) return next();
    return protect(req, res, async () => {
      try {
        await recordUsage(req.user._id, typeof tool === "function" ? tool(req) : tool);
      } catch (error) {
        // Keep the tool available if recording metrics fails.
        console.error("Usage recording failed:", error.code || error.name);
      }
      return next();
    });
  };
}
