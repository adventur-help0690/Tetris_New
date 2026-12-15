import { startGuestSession } from "./firebase.js";

const reminder = document.getElementById("guestReminder");
const accountLink = document.getElementById("accountLink");
const guestStatus = document.getElementById("guestStatus");
const GUEST_REMINDER_MS = 7 * 24 * 60 * 60 * 1000;

function showGuestReminder(createdAt) {
    if (!reminder || !createdAt) {
        return;
    }

    const shouldRemind = Date.now() - createdAt >= GUEST_REMINDER_MS;
    reminder.hidden = !shouldRemind;
}

export async function initializeGuestLifecycle() {
    let guestCreatedAt = null;
    try {
        await startGuestSession(({ user, isGuest, createdAt, error }) => {
            if (error) {
                if (guestStatus) guestStatus.textContent = "Guest activity sync failed.";
                return;
            }
            if (accountLink) {
                accountLink.textContent = isGuest ? "Guest account · Create account" : "Account";
                accountLink.href = isGuest ? "Account.html?mode=register" : "Account.html";
            }
            if (guestStatus) {
                guestStatus.textContent = isGuest
                    ? "Playing as guest"
                    : `Signed in as ${user.displayName || user.email}`;
            }
            guestCreatedAt = isGuest ? createdAt : null;
            showGuestReminder(guestCreatedAt);
        });
        window.setInterval(() => showGuestReminder(guestCreatedAt), 60 * 1000);
    } catch (error) {
        console.error("Unable to start a guest session.", error);
        if (guestStatus) guestStatus.textContent = "Guest sign-in is unavailable. Check your connection.";
    }
}
