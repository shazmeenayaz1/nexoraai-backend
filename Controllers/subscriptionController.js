import User from "../Models/userModel.js";

// @desc    Get current user subscription
// @route   GET /api/subscription/current
// @access  Private
export const getSubscription = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("subscription name email");
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    res.json({
      success: true,
      subscription: user.subscription || {
        plan: "Free",
        status: "active",
        billingCycle: "monthly",
      },
    });
  } catch (error) {
    console.error("getSubscription error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Upgrade / change subscription plan
// @route   POST /api/subscription/upgrade
// @access  Private
export const upgradeSubscription = async (req, res) => {
  try {
    const { plan, billingCycle = "monthly", paymentMethod = "card", last4 = "4242" } = req.body;

    const validPlans = ["Free", "Pro", "Enterprise"];
    if (!validPlans.includes(plan)) {
      return res.status(400).json({
        success: false,
        message: "Invalid subscription plan. Choose Free, Pro, or Enterprise.",
      });
    }

    const now = new Date();
    const renewDate = new Date();
    if (billingCycle === "annual") {
      renewDate.setFullYear(now.getFullYear() + 1);
    } else {
      renewDate.setMonth(now.getMonth() + 1);
    }

    let amountPaid = 0;
    if (plan === "Pro") {
      amountPaid = billingCycle === "annual" ? 190 : 19;
    } else if (plan === "Enterprise") {
      amountPaid = billingCycle === "annual" ? 490 : 49;
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      {
        subscription: {
          plan,
          status: "active",
          billingCycle,
          startDate: now,
          renewDate: plan === "Free" ? null : renewDate,
          amountPaid,
        },
      },
      { new: true }
    ).select("-password");

    res.json({
      success: true,
      message: `Successfully upgraded to ${plan} Plan!`,
      user: updatedUser,
      subscription: updatedUser.subscription,
    });
  } catch (error) {
    console.error("upgradeSubscription error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Cancel subscription
// @route   POST /api/subscription/cancel
// @access  Private
export const cancelSubscription = async (req, res) => {
  try {
    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      {
        subscription: {
          plan: "Free",
          status: "active",
          billingCycle: "monthly",
          startDate: new Date(),
          renewDate: null,
          amountPaid: 0,
        },
      },
      { new: true }
    ).select("-password");

    res.json({
      success: true,
      message: "Subscription successfully canceled. Reverted to Free plan.",
      user: updatedUser,
      subscription: updatedUser.subscription,
    });
  } catch (error) {
    console.error("cancelSubscription error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

