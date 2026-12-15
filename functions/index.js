const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore, Timestamp } = require("firebase-admin/firestore");
const { onSchedule } = require("firebase-functions/v2/scheduler");

initializeApp();

const firestore = getFirestore();
const auth = getAuth();
const GUEST_INACTIVITY_MS = 7 * 24 * 60 * 60 * 1000;

exports.deleteInactiveGuestAccounts = onSchedule("every 60 minutes", async () => {
    const cutoff = Timestamp.fromMillis(Date.now() - GUEST_INACTIVITY_MS);
    const expiredGuests = await firestore.collection("guestAccounts")
        .where("lastActiveAt", "<", cutoff)
        .limit(500)
        .get();
    const failures = [];

    for (const guestDocument of expiredGuests.docs) {
        try {
            const latestDocument = await guestDocument.ref.get();
            const latestActivity = latestDocument.get("lastActiveAt");
            if (!latestActivity || latestActivity.toMillis() >= cutoff.toMillis()) {
                continue;
            }

            let user;
            try {
                user = await auth.getUser(guestDocument.id);
            } catch (error) {
                if (error.code === "auth/user-not-found") {
                    await firestore.recursiveDelete(firestore.doc(`players/${guestDocument.id}`));
                    await guestDocument.ref.delete();
                    continue;
                }
                throw error;
            }

            if (user.providerData.length > 0) {
                await guestDocument.ref.delete();
                continue;
            }

            await auth.deleteUser(guestDocument.id);
            await firestore.recursiveDelete(firestore.doc(`players/${guestDocument.id}`));
            await guestDocument.ref.delete();
        } catch (error) {
            console.error(`Unable to clean up guest ${guestDocument.id}.`, error);
            failures.push(error);
        }
    }

    if (failures.length > 0) {
        throw new Error(`Failed to clean up ${failures.length} inactive guest account(s).`);
    }
});
