import Workspace, { savedConversationCount } from "../Models/workspaceModel.js";
import { sendPayload } from "../Config/sendPayload.js";

const saveWorkspaceSection = async (user, changes) => {
  const options = { runValidators: true };
  try {
    await Workspace.updateOne({ user }, { $set: changes }, { ...options, upsert: true });
  } catch (error) {
    if (error.code !== 11000) throw error;
    await Workspace.updateOne({ user }, { $set: changes }, options);
  }
};
const isRecord = (item) => item !== null && typeof item === "object" && !Array.isArray(item);
const validId = (id) => typeof id === "string" && /^[a-zA-Z0-9_-]{1,128}$/.test(id) &&
  !["constructor", "prototype", "__proto__"].includes(id);
const validSelection = (id) => id == null || id === "" || validId(id);
const validWorkspace = (items, histories) =>
  Array.isArray(items) && new Set(items.map(item => item?.id)).size === items.length && items.every((item) => isRecord(item) && validId(item.id)) &&
  isRecord(histories) && Object.entries(histories).every(([id, messages]) =>
    validId(id) && Array.isArray(messages) && messages.every(isRecord));

export const getWorkspaceSummary = async (req, res) => {
  const [summary] = await Workspace.aggregate([
    { $match: { user: req.user._id } },
    { $project: {
      _id: 0,
      files: { $size: { $ifNull: ["$aiFiles.files", []] } },
      conversations: savedConversationCount,
    } },
  ]);
  return res.json({ success: true, summary: summary ?? { files: 0, conversations: 0 } });
};

// GET /api/workspace
export const getWorkspace = async (req, res) => {
  try {
    const workspace = await Workspace.findOne({ user: req.user._id });
    return sendPayload(res.type("json"), Buffer.from(JSON.stringify({
      success: true,
      workspace: {
        aiChat: workspace?.aiChat ?? { conversations: [], histories: {}, activeChatId: "" },
        aiFiles: workspace?.aiFiles ?? { files: [], histories: {}, selectedFileId: null },
      },
    })));
  } catch (error) {
    console.error("getWorkspace error:", error.code || error.name);
    return res.status(500).json({
      success: false,
      message: "Failed to load workspace",
    });
  }
};

// PUT /api/workspace/ai-chat
export const saveAiChat = async (req, res) => {
  try {
    const { conversations, histories, activeChatId } = req.body || {};

    if (!validWorkspace(conversations, histories) || !validSelection(activeChatId)) {
      return res.status(400).json({
        success: false,
        message: "conversations (array) and histories (object) are required",
      });
    }

    if (Buffer.byteLength(JSON.stringify(req.body)) > 7 * 1024 * 1024) {
      return res.status(413).json({ success: false, message: "Chat workspace exceeds the storage limit." });
    }
    const trimmedConversations = conversations.map((c) => ({
      id: String(c.id || ""),
      title: String(c.title || "New chat").slice(0, 200),
      time: String(c.time || ""),
    }));

    const trimmedHistories = {};
    for (const { id: chatId } of trimmedConversations) {
      const messages = Object.hasOwn(histories, chatId) ? histories[chatId] : [];
      trimmedHistories[chatId] = messages.map((m) => ({
        id: String(m.id || ""),
        sender: m.sender === "ai" ? "ai" : "user",
        text: String(m.text || ""),
      }));
    }

    await saveWorkspaceSection(req.user._id, { aiChat: {
      conversations: trimmedConversations,
      histories: trimmedHistories,
      activeChatId: trimmedConversations.some(item => item.id === activeChatId) ? activeChatId : trimmedConversations[0]?.id || "",
    } });

    return res.json({ success: true, message: "AI Chat history saved" });
  } catch (error) {
    console.error("saveAiChat error:", error.code || error.name);
    return res.status(500).json({
      success: false,
      message: "Failed to save AI Chat history",
    });
  }
};

// PUT /api/workspace/ai-files
export const saveAiFiles = async (req, res) => {
  try {
    const { files, histories, selectedFileId } = req.body || {};

    if (!validWorkspace(files, histories) || !validSelection(selectedFileId)) {
      return res.status(400).json({
        success: false,
        message: "files (array) and histories (object) are required",
      });
    }

    if (Buffer.byteLength(JSON.stringify(req.body)) > 7 * 1024 * 1024) {
      return res.status(413).json({ success: false, message: "File workspace exceeds the storage limit." });
    }

    const trimmedFiles = files.map((f) => ({
      id: String(f.id || ""),
      name: String(f.name || "document").slice(0, 300),
      type: String(f.type || "DOC").slice(0, 20),
      size: String(f.size || ""),
      meta: String(f.meta || "").slice(0, 200),
      date: String(f.date || ""),
      status: String(f.status || ""),
      chunks: String(f.chunks || ""),
      summary: String(f.summary || "").slice(0, 2000),
      content: String(f.content || ""),
    }));

    const trimmedHistories = {};
    for (const { id: fileId } of trimmedFiles) {
      const messages = Object.hasOwn(histories, fileId) ? histories[fileId] : [];
      trimmedHistories[fileId] = messages.map((m) => ({
        id: String(m.id || ""),
        sender: m.sender === "ai" ? "ai" : "user",
        text: String(m.text || ""),
      }));
    }

    await saveWorkspaceSection(req.user._id, { aiFiles: {
      files: trimmedFiles,
      histories: trimmedHistories,
      selectedFileId: trimmedFiles.some(item => item.id === selectedFileId) ? selectedFileId : null,
    } });

    return res.json({ success: true, message: "AI Files history saved" });
  } catch (error) {
    console.error("saveAiFiles error:", error.code || error.name);
    return res.status(500).json({
      success: false,
      message: "Failed to save AI Files history",
    });
  }
};
