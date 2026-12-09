import mongoose from "mongoose";

const workspaceSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    aiChat: {
      conversations: {
        type: [
          {
            id: String,
            title: String,
            time: String,
          },
        ],
        default: [],
      },
      histories: {
        type: mongoose.Schema.Types.Mixed,
        default: {},
      },
      activeChatId: {
        type: String,
        default: "",
      },
    },
    aiFiles: {
      files: {
        type: [
          {
            id: String,
            name: String,
            type: { type: String },
            size: String,
            meta: String,
            date: String,
            status: String,
            chunks: String,
            summary: String,
            content: String,
          },
        ],
        default: [],
      },
      histories: {
        type: mongoose.Schema.Types.Mixed,
        default: {},
      },
      selectedFileId: {
        type: String,
        default: null,
      },
    },
  },
  { timestamps: true }
);

const Workspace = mongoose.model("Workspace", workspaceSchema);

export const savedConversationCount = { $size: { $filter: {
  input: { $objectToArray: { $ifNull: ["$aiChat.histories", {}] } },
  as: "history",
  cond: { $and: [
    { $in: ["$$history.k", { $ifNull: ["$aiChat.conversations.id", []] }] },
    { $gt: [{ $size: { $cond: [{ $isArray: "$$history.v" }, "$$history.v", []] } }, 0] },
  ] },
} } };

export default Workspace;
