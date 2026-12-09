export const catalog = [
    { id: "Free", description: "Use Nexora AI with the standard account features." },
    { id: "Demo", description: "Preview changing plans without changing access to tools." },
];
export const plans = catalog.map(({ id }) => id);

export function effectiveSubscription(subscription) {
    return {
        plan: subscription?.plan === "Demo" ? "Demo" : "Free",
        status: "active",
        startDate: subscription?.startDate ?? null,
    };
}
