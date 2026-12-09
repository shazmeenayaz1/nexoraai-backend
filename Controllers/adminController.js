import User from "../Models/userModel.js";
import ToolUsage, { tools } from "../Models/toolUsage.js";
import Workspace, { savedConversationCount } from "../Models/workspaceModel.js";
import { effectiveSubscription, plans } from "../Models/subscription.js";

const planGroup = {
  $group: {
    _id: { $cond: [{ $eq: ["$subscription.plan", "Demo"] }, "Demo", "Free"] },
    count: { $sum: 1 },
  },
};
const planCounts = (groups) => ({ Free: 0, Demo: 0, ...Object.fromEntries(groups.map(({ _id, count }) => [_id, count])) });
const withEffectivePlan = (user) => ({ ...user, subscription: effectiveSubscription(user.subscription) });

const getPageOptions = (query) => ({
  page: Math.min(100000, Math.max(1, Number.parseInt(query.page, 10) || 1)),
  limit: Math.min(50, Math.max(1, Number.parseInt(query.limit, 10) || 10)),
});

const getSearchFilter = (search) => {
  const filter = { role: "user" };
  if (!search) return filter;

  const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  filter.$or = [
    { name: { $regex: escapedSearch, $options: "i" } },
    { email: { $regex: escapedSearch, $options: "i" } },
    { phone: { $regex: escapedSearch, $options: "i" } },
  ];
  return filter;
};

export const getUsage = async (_req, res) => {
  const groups = await ToolUsage.aggregate([
    { $group: { _id: "$tool", count: { $sum: "$requests" } } },
  ]);
  const counts = new Map(groups.map(({ _id, count }) => [_id, count]));
  return res.json({
    success: true,
    tools: Object.entries(tools).map(([id, name]) => ({ id, name, count: counts.get(id) ?? 0 })),
  });
};

export const getAdminProfile = async (req, res) => {
  const user = req.user;
  return res.status(200).json({
    success: true,
    user: {
      id: user._id,
      adminStartPage: user.adminStartPage || "/admin",
      name: user.name,
      email: user.email,
      phone: user.phone,
      image: user.image,
      role: user.role,
      isVerified: user.isVerified,
    },
  });
};

export const updateAdminSettings = async (req, res) => {
  const { adminStartPage } = req.body || {};
  if (!["/admin", "/admin/users"].includes(adminStartPage)) {
    return res.status(400).json({ success: false, message: "Choose an available admin page." });
  }
  await User.updateOne({ _id: req.user._id, role: "admin" }, { $set: { adminStartPage } });
  return res.json({ success: true, adminStartPage });
};

export const getUsers = async (req, res) => {
  try {
    const { page, limit } = getPageOptions(req.query);
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const filter = getSearchFilter(search);

    const [users, total, totalUsers, verifiedUsers, demoUsers] = await Promise.all([
      User.find(filter)
        .select("name email phone image role isVerified subscription createdAt")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
      User.countDocuments({ role: "user" }),
      User.countDocuments({ role: "user", isVerified: true }),
      User.countDocuments({
        role: "user",
        "subscription.plan": "Demo",
      }),
    ]);

    return res.status(200).json({
      success: true,
      users: users.map(withEffectivePlan),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      stats: {
        totalUsers,
        verifiedUsers,
        demoUsers,
        freeUsers: totalUsers - demoUsers,
      },
    });
  } catch (error) {
    console.error("Admin users error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load users right now",
    });
  }
};

export const getOverview = async (req, res) => {
  try {
    const now = new Date();
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const firstMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));

    const [
      totalUsers,
      verifiedUsers,
      monthlySignups,
      planGroups,
      signupsByMonth,
      recentUsers,
      workspaceTotals,
    ] = await Promise.all([
      User.countDocuments({ role: "user" }),
      User.countDocuments({ role: "user", isVerified: true }),
      User.countDocuments({ role: "user", createdAt: { $gte: monthStart } }),
      User.aggregate([
        { $match: { role: "user" } },
        planGroup,
      ]),
      User.aggregate([
        { $match: { role: "user", createdAt: { $gte: firstMonth } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      User.find({ role: "user" })
        .select("name email image isVerified subscription.plan createdAt")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Workspace.aggregate([
        {
          $lookup: {
            from: User.collection.name,
            localField: "user",
            foreignField: "_id",
            as: "owner",
          },
        },
        { $unwind: "$owner" },
        { $match: { "owner.role": "user" } },
        {
          $group: {
            _id: null,
            savedConversations: {
              $sum: savedConversationCount,
            },
            savedFiles: {
              $sum: { $size: { $ifNull: ["$aiFiles.files", []] } },
            },
          },
        },
      ]),
    ]);

    const signupCounts = new Map(signupsByMonth.map((item) => [item._id, item.count]));
    const signupHistory = Array.from({ length: 6 }, (_, index) => {
      const month = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + index, 1));
      const key = `${month.getUTCFullYear()}-${String(month.getUTCMonth() + 1).padStart(2, "0")}`;
      return {
        month: month.toLocaleDateString("en", { month: "short", timeZone: "UTC" }),
        count: signupCounts.get(key) || 0,
      };
    });

    const counts = planCounts(planGroups);

    return res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        verifiedUsers,
        activeDemoPlans: counts.Demo,
        monthlySignups,
        plans: counts,
        savedConversations: workspaceTotals[0]?.savedConversations || 0,
        savedFiles: workspaceTotals[0]?.savedFiles || 0,
      },
      signupHistory,
      adminName: req.user.name,
      recentUsers: recentUsers.map(withEffectivePlan),
    });
  } catch (error) {
    console.error("Admin overview error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load admin overview right now",
    });
  }
};

export const getSubscriptions = async (req, res) => {
  try {
    const { page, limit } = getPageOptions(req.query);
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const filter = getSearchFilter(search);
    const plan = typeof req.query.plan === "string" ? req.query.plan : "";
    if (plan && !plans.includes(plan)) {
      return res.status(400).json({ success: false, message: "Choose Free or Demo." });
    }
    if (plan) filter["subscription.plan"] = plan === "Demo" ? "Demo" : { $ne: "Demo" };

    const [users, total, groups] = await Promise.all([
      User.find(filter)
        .select("name email subscription createdAt")
        .sort({ "subscription.startDate": -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
      User.aggregate([
        { $match: { role: "user" } },
        planGroup,
      ]),
    ]);

    const summary = planCounts(groups);

    return res.status(200).json({
      success: true,
      users: users.map(withEffectivePlan),
      summary,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Admin subscriptions error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load subscription records right now",
    });
  }
};

export const getFiles = async (req, res) => {
  try {
    const { page, limit } = getPageOptions(req.query);
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const pipeline = [
      { $project: { user: 1, "aiFiles.files.id": 1, "aiFiles.files._id": 1, "aiFiles.files.name": 1,
        "aiFiles.files.type": 1, "aiFiles.files.size": 1, "aiFiles.files.date": 1, "aiFiles.files.status": 1 } },
      { $unwind: "$aiFiles.files" },
      {
        $lookup: {
          from: User.collection.name,
          localField: "user",
          foreignField: "_id",
          pipeline: [{ $project: { name: 1, email: 1, role: 1 } }],
          as: "owner",
        },
      },
      { $unwind: "$owner" },
      { $match: { "owner.role": "user" } },
    ];

    if (search) {
      pipeline.push({
        $match: {
          $or: [
            { "aiFiles.files.name": { $regex: escapedSearch, $options: "i" } },
            { "owner.name": { $regex: escapedSearch, $options: "i" } },
            { "owner.email": { $regex: escapedSearch, $options: "i" } },
          ],
        },
      });
    }

    const [result] = await Workspace.aggregate([
      ...pipeline,
      {
        $facet: {
          files: [
            { $sort: { "aiFiles.files.date": -1, "aiFiles.files._id": -1 } },
            { $skip: (page - 1) * limit },
            { $limit: limit },
            {
              $project: {
                _id: 0,
                id: "$aiFiles.files.id",
                name: "$aiFiles.files.name",
                type: "$aiFiles.files.type",
                size: "$aiFiles.files.size",
                date: "$aiFiles.files.date",
                status: "$aiFiles.files.status",
                owner: "$owner.name",
                email: "$owner.email",
              },
            },
          ],
          total: [{ $count: "count" }],
        },
      },
    ]);
    const total = result.total[0]?.count || 0;

    return res.status(200).json({
      success: true,
      files: result.files,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      presentationsTracked: false,
    });
  } catch (error) {
    console.error("Admin files error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load saved files right now",
    });
  }
};

export const getActivity = async (req, res) => {
  try {
    const [newUsers, activePlans] = await Promise.all([
      User.find({ role: "user" })
        .select("name email createdAt")
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
      User.find({
        role: "user",
        "subscription.plan": "Demo",
      })
        .select("name email subscription.plan subscription.startDate")
        .sort({ "subscription.startDate": -1 })
        .limit(10)
        .lean(),
    ]);

    const activities = [
      ...newUsers.map((user) => ({
        id: `signup-${user._id}`,
        kind: "signup",
        title: "New user registered",
        description: `${user.name} (${user.email})`,
        date: user.createdAt,
      })),
      ...activePlans.map((user) => ({
        id: `plan-${user._id}`,
        kind: "subscription",
        title: `${user.subscription.plan} plan currently recorded`,
        description: `${user.name} (${user.email})`,
        date: user.subscription.startDate || null,
      })),
    ]
      .sort((left, right) => new Date(right.date || 0) - new Date(left.date || 0))
      .slice(0, 15);

    return res.status(200).json({ success: true, activities });
  } catch (error) {
    console.error("Admin activity error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load platform activity right now",
    });
  }
};
