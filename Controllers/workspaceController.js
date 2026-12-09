import Workspace from "../Models/workspaceModel.js";

const emptyWorkspace = () => ({
  aiChat: {
    conversations: [],
    histories: {},
    activeChatId: "",
  },
  aiFiles: {
    files: [],
    histories: {},
    selectedFileId: null,
  },
});

const getOrCreateWorkspace = async (userId) => {
  let workspace = await Workspace.findOne({ user: userId });
  if (!workspace) {
    workspace = await Workspace.create({
      user: userId,
      ...emptyWorkspace(),
    });
  }
  return workspace;
};

// GET /api/workspace
export const getWorkspace = async (req, res) => {
  try {
    const workspace = await getOrCreateWorkspace(req.user._id);
    return res.json({
      success: true,
      workspace: {
        aiChat: workspace.aiChat || emptyWorkspace().aiChat,
        aiFiles: workspace.aiFiles || emptyWorkspace().aiFiles,
      },
    });
  } catch (error) {
    console.error("getWorkspace error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to load workspace",
    });
  }
};

// PUT /api/workspace/ai-chat
export const saveAiChat = async (req, res) => {
  try {
    const { conversations, histories, activeChatId } = req.body || {};

    if (!Array.isArray(conversations) || typeof histories !== "object" || histories === null) {
      return res.status(400).json({
        success: false,
        message: "conversations (array) and histories (object) are required",
      });
    }

    // Cap payload size roughly: keep last 40 chats, trim message text length
    const trimmedConversations = conversations.slice(0, 40).map((c) => ({
      id: String(c.id || ""),
      title: String(c.title || "New chat").slice(0, 200),
      time: String(c.time || ""),
    }));

    const trimmedHistories = {};
    for (const [chatId, messages] of Object.entries(histories)) {
      if (!Array.isArray(messages)) continue;
      trimmedHistories[chatId] = messages.slice(-80).map((m) => ({
        id: String(m.id || ""),
        sender: m.sender === "ai" ? "ai" : "user",
        text: String(m.text || "").slice(0, 20000),
      }));
    }

    const workspace = await getOrCreateWorkspace(req.user._id);
    workspace.aiChat = {
      conversations: trimmedConversations,
      histories: trimmedHistories,
      activeChatId: String(activeChatId || trimmedConversations[0]?.id || ""),
    };
    workspace.markModified("aiChat");
    workspace.markModified("aiChat.histories");
    await workspace.save();

    return res.json({ success: true, message: "AI Chat history saved" });
  } catch (error) {
    console.error("saveAiChat error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to save AI Chat history",
    });
  }
};

// PUT /api/workspace/ai-files
export const saveAiFiles = async (req, res) => {
  try {
    const { files, histories, selectedFileId } = req.body || {};

    if (!Array.isArray(files) || typeof histories !== "object" || histories === null) {
      return res.status(400).json({
        success: false,
        message: "files (array) and histories (object) are required",
      });
    }

    const trimmedFiles = files.slice(0, 30).map((f) => ({
      id: String(f.id || ""),
      name: String(f.name || "document").slice(0, 300),
      type: String(f.type || "DOC").slice(0, 20),
      size: String(f.size || ""),
      meta: String(f.meta || "").slice(0, 200),
      date: String(f.date || ""),
      status: String(f.status || ""),
      chunks: String(f.chunks || ""),
      summary: String(f.summary || "").slice(0, 2000),
      content: String(f.content || "").slice(0, 60000),
    }));

    const trimmedHistories = {};
    for (const [fileId, messages] of Object.entries(histories)) {
      if (!Array.isArray(messages)) continue;
      trimmedHistories[fileId] = messages.slice(-80).map((m) => ({
        id: String(m.id || ""),
        sender: m.sender === "ai" ? "ai" : "user",
        text: String(m.text || "").slice(0, 20000),
      }));
    }

    const workspace = await getOrCreateWorkspace(req.user._id);
    workspace.aiFiles = {
      files: trimmedFiles,
      histories: trimmedHistories,
      selectedFileId: selectedFileId ? String(selectedFileId) : null,
    };
    workspace.markModified("aiFiles");
    workspace.markModified("aiFiles.histories");
    await workspace.save();

    return res.json({ success: true, message: "AI Files history saved" });
  } catch (error) {
    console.error("saveAiFiles error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to save AI Files history",
    });
  }
};
