import User from "../Models/userModel.js";
import { effectiveSubscription, plans } from "../Models/subscription.js";

export function getSubscription(req, res) {
    return res.json({ success: true, subscription: effectiveSubscription(req.user.subscription) });
}

async function setPlan(req, res, plan) {
    try {
        const updatedUser = await User.findOneAndUpdate(
            { _id: req.user._id, isVerified: true },
            { $set: { subscription: { plan, status: "active", startDate: new Date() } } },
            { returnDocument: "after", runValidators: true },
        ).select("-password");
        if (!updatedUser) return res.status(404).json({ success: false, message: "User not found." });

        return res.json({
            success: true,
            message: plan === "Demo" ? "Demo plan selected." : "Free plan selected.",
            user: updatedUser,
            subscription: effectiveSubscription(updatedUser.subscription),
        });
    } catch (error) {
        console.error("Subscription update failed:", error.code || error.name);
        return res.status(500).json({ success: false, message: "Subscription service encountered an error." });
    }
}

export function upgradeSubscription(req, res) {
    const { plan } = req.body || {};
    if (!plans.includes(plan)) {
        return res.status(400).json({ success: false, message: "Choose Free or Demo." });
    }
    return setPlan(req, res, plan);
}

export function cancelSubscription(req, res) {
    return setPlan(req, res, "Free");
}
