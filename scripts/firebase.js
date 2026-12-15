import { firebaseConfig } from "./firebase-config.js";

let servicesPromise;

export function getFirebaseServices() {
    if (!servicesPromise) {
        servicesPromise = Promise.all([
            import("https://www.gstatic.com/firebasejs/11.0.0/firebase-app.js"),
            import("https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js"),
            import("https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js")
        ]).then(([appModule, authModule, firestoreModule]) => {
            const app = appModule.initializeApp(firebaseConfig);
            return {
                auth: authModule.getAuth(app),
                authModule,
                firestore: firestoreModule.getFirestore(app),
                firestoreModule
            };
        }).catch((error) => {
            servicesPromise = null;
            throw error;
        });
    }

    return servicesPromise;
}

async function getOrCreateCurrentUser(auth, authModule) {
    await auth.authStateReady();
    return auth.currentUser || (await authModule.signInAnonymously(auth)).user;
}

export async function startGuestSession(onSession) {
    const { auth, authModule, firestore, firestoreModule } = await getFirebaseServices();
    const user = await getOrCreateCurrentUser(auth, authModule);

    if (!user.isAnonymous) {
        onSession({ user, isGuest: false, createdAt: null });
        return;
    }

    const guestRef = firestoreModule.doc(firestore, "guestAccounts", user.uid);
    const guestSnapshot = await firestoreModule.getDoc(guestRef);
    const now = firestoreModule.serverTimestamp();

    if (guestSnapshot.exists()) {
        await firestoreModule.updateDoc(guestRef, { lastActiveAt: now });
    } else {
        await firestoreModule.setDoc(guestRef, {
            createdAt: now,
            lastActiveAt: now
        });
    }

    const initialData = guestSnapshot.exists() ? guestSnapshot.data() : null;
    const createdAt = initialData && initialData.createdAt
        ? initialData.createdAt.toMillis()
        : Date.now();
    onSession({ user, isGuest: true, createdAt });

    let lastActivityWrite = Date.now();
    let writeInProgress = false;
    const recordActivity = async () => {
        if (document.visibilityState !== "visible" ||
            Date.now() - lastActivityWrite < 15 * 60 * 1000 ||
            writeInProgress) {
            return;
        }

        writeInProgress = true;
        try {
            await firestoreModule.updateDoc(guestRef, {
                lastActiveAt: firestoreModule.serverTimestamp()
            });
            lastActivityWrite = Date.now();
        } catch (error) {
            console.error("Unable to update guest activity.", error);
            onSession({ user, isGuest: true, createdAt, error });
        } finally {
            writeInProgress = false;
        }
    };

    ["pointerdown", "keydown", "touchstart", "visibilitychange"].forEach((eventName) => {
        window.addEventListener(eventName, recordActivity, { passive: true });
    });
}

const recordFields = {
    "40L": "bestTimeMs",
    Bltz: "bestScore",
    "20G": "bestTimeMs",
    "20TSD": "bestTimeMs",
    CHSE: "bestTimeMs"
};

function isBetterRecord(mode, candidate, previous) {
    return !Number.isSafeInteger(previous) ||
        (mode === "Bltz" ? candidate > previous : candidate < previous);
}

export async function saveGameRecord(mode, value) {
    if (!Object.prototype.hasOwnProperty.call(recordFields, mode)) {
        throw new Error("Cannot save an invalid game result.");
    }
    const field = recordFields[mode];
    if (!field || !Number.isSafeInteger(value) || value < 0 ||
        (field === "bestTimeMs" && value === 0)) {
        throw new Error("Cannot save an invalid game result.");
    }

    const { auth, authModule, firestore, firestoreModule } = await getFirebaseServices();
    const user = await getOrCreateCurrentUser(auth, authModule);
    const personalBestRef = firestoreModule.doc(
        firestore,
        "players",
        user.uid,
        "bestScores",
        mode
    );
    const worldRecordRef = firestoreModule.doc(firestore, "worldRecords", mode);

    return firestoreModule.runTransaction(firestore, async (transaction) => {
        const [personalBestSnapshot, worldRecordSnapshot] = await Promise.all([
            transaction.get(personalBestRef),
            transaction.get(worldRecordRef)
        ]);
        const previousPersonalBest = personalBestSnapshot.exists()
            ? personalBestSnapshot.data()[field]
            : null;
        const previousWorldRecord = worldRecordSnapshot.exists()
            ? worldRecordSnapshot.data().value
            : null;
        const isNewPersonalBest = isBetterRecord(mode, value, previousPersonalBest);
        const isNewWorldRecord = isBetterRecord(mode, value, previousWorldRecord);

        if (isNewPersonalBest) {
            transaction.set(personalBestRef, {
                [field]: value,
                updatedAt: firestoreModule.serverTimestamp()
            });
        }
        if (isNewWorldRecord) {
            transaction.set(worldRecordRef, {
                value,
                updatedAt: firestoreModule.serverTimestamp()
            });
        }

        return { isNewPersonalBest, isNewWorldRecord };
    });
}

export async function getGameRecords() {
    const { auth, firestore, firestoreModule } = await getFirebaseServices();
    await auth.authStateReady();
    const user = auth.currentUser;
    if (!user) {
        return { personalBests: {}, worldRecords: {} };
    }

    const [personalBestSnapshot, worldRecordSnapshots] = await Promise.all([
        firestoreModule.getDocs(
            firestoreModule.collection(firestore, "players", user.uid, "bestScores")
        ),
        Promise.all(Object.keys(recordFields).map((mode) =>
            firestoreModule.getDoc(firestoreModule.doc(firestore, "worldRecords", mode))
        ))
    ]);

    const personalBests = Object.fromEntries(personalBestSnapshot.docs
        .filter((record) => recordFields[record.id])
        .map((record) => [record.id, record.data()[recordFields[record.id]]]));
    const worldRecords = Object.fromEntries(worldRecordSnapshots
        .map((record) => [record.id, record.exists() ? record.data().value : null]));

    return { personalBests, worldRecords };
}
