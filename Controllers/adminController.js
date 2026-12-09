import User from "../Models/userModel.js";
import Workspace from "../Models/workspaceModel.js";

const getPageOptions = (query) => ({
  page: Math.max(1, Number.parseInt(query.page, 10) || 1),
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

export const getAdminProfile = async (req, res) => {
  const user = req.user;
  return res.status(200).json({
    success: true,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      image: user.image,
      role: user.role,
      isVerified: user.isVerified,
    },
  });
};

export const getUsers = async (req, res) => {
  try {
    const { page, limit } = getPageOptions(req.query);
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const filter = getSearchFilter(search);

    const [users, total, totalUsers, verifiedUsers, paidUsers] = await Promise.all([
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
        "subscription.plan": { $in: ["Pro", "Enterprise"] },
      }),
    ]);

    return res.status(200).json({
      success: true,
      users,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      stats: {
        totalUsers,
        verifiedUsers,
        paidUsers,
        freeUsers: totalUsers - paidUsers,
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
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const firstMonth = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const [
      totalUsers,
      verifiedUsers,
      activeSubscriptions,
      monthlySignups,
      planGroups,
      signupsByMonth,
      recentUsers,
      workspaceTotals,
    ] = await Promise.all([
      User.countDocuments({ role: "user" }),
      User.countDocuments({ role: "user", isVerified: true }),
      User.countDocuments({
        role: "user",
        "subscription.plan": { $in: ["Pro", "Enterprise"] },
        "subscription.status": "active",
      }),
      User.countDocuments({ role: "user", createdAt: { $gte: monthStart } }),
      User.aggregate([
        { $match: { role: "user" } },
        {
          $group: {
            _id: { $ifNull: ["$subscription.plan", "Free"] },
            count: { $sum: 1 },
            recordedAmount: { $sum: { $ifNull: ["$subscription.amountPaid", 0] } },
          },
        },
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
              $sum: { $size: { $ifNull: ["$aiChat.conversations", []] } },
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
      const month = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
      const key = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}`;
      return {
        month: month.toLocaleDateString("en", { month: "short" }),
        count: signupCounts.get(key) || 0,
      };
    });

    const planCounts = { Free: 0, Pro: 0, Enterprise: 0 };
    let recordedPlanAmount = 0;
    for (const group of planGroups) {
      if (Object.hasOwn(planCounts, group._id)) planCounts[group._id] = group.count;
      recordedPlanAmount += group.recordedAmount || 0;
    }

    return res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        verifiedUsers,
        activeSubscriptions,
        monthlySignups,
        recordedPlanAmount,
        plans: planCounts,
        savedConversations: workspaceTotals[0]?.savedConversations || 0,
        savedFiles: workspaceTotals[0]?.savedFiles || 0,
      },
      signupHistory,
      recentUsers,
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
    if (["Free", "Pro", "Enterprise"].includes(plan)) {
      filter["subscription.plan"] = plan;
    }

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
        {
          $group: {
            _id: { $ifNull: ["$subscription.plan", "Free"] },
            count: { $sum: 1 },
            recordedAmount: { $sum: { $ifNull: ["$subscription.amountPaid", 0] } },
          },
        },
      ]),
    ]);

    const summary = { Free: 0, Pro: 0, Enterprise: 0, recordedPlanAmount: 0 };
    for (const group of groups) {
      if (Object.hasOwn(summary, group._id)) summary[group._id] = group.count;
      summary.recordedPlanAmount += group.recordedAmount || 0;
    }

    return res.status(200).json({
      success: true,
      users,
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
      { $unwind: "$aiFiles.files" },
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
        "subscription.plan": { $in: ["Pro", "Enterprise"] },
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
