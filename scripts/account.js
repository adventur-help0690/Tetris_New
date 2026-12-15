import { getFirebaseServices } from "./firebase.js";

const form = document.getElementById("accountForm");
const title = document.getElementById("formTitle");
const description = document.getElementById("formDescription");
const usernameField = document.getElementById("usernameField");
const usernameInput = document.getElementById("username");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const confirmPasswordField = document.getElementById("confirmPasswordField");
const confirmPasswordInput = document.getElementById("confirmPassword");
const message = document.getElementById("accountMessage");
const submitButton = document.getElementById("submitButton");
const loginTab = document.getElementById("loginTab");
const registerTab = document.getElementById("registerTab");
const switchPrompt = document.getElementById("switchPrompt");
const switchModeButton = document.getElementById("switchModeButton");

let isRegisterMode = false;

function setMode(registerMode) {
    isRegisterMode = registerMode;
    const modeTitle = registerMode ? "Create Account" : "Login";

    document.title = modeTitle;
    title.textContent = registerMode ? "Create your account" : "Welcome back";
    description.textContent = registerMode
        ? "Create an account to save your place."
        : "Log in to continue playing.";
    submitButton.textContent = registerMode ? "Create account" : "Login";
    usernameField.hidden = !registerMode;
    usernameInput.required = registerMode;
    confirmPasswordField.hidden = !registerMode;
    confirmPasswordInput.required = registerMode;
    passwordInput.autocomplete = registerMode ? "new-password" : "current-password";
    loginTab.classList.toggle("is-active", !registerMode);
    registerTab.classList.toggle("is-active", registerMode);
    loginTab.setAttribute("aria-pressed", String(!registerMode));
    registerTab.setAttribute("aria-pressed", String(registerMode));
    switchPrompt.textContent = registerMode ? "Already have an account?" : "New to Tetris?";
    switchModeButton.textContent = registerMode ? "Log in" : "Create an account";
    message.textContent = "";
}

function getErrorMessage(error) {
    const messages = {
        "auth/email-already-in-use": "An account already exists for this email.",
        "auth/credential-already-in-use": "This email already has an account. Log in with that account instead.",
        "auth/invalid-credential": "The email or password is incorrect.",
        "auth/invalid-email": "Enter a valid email address.",
        "auth/too-many-requests": "Too many attempts. Please wait a moment and try again.",
        "auth/weak-password": "Choose a stronger password with at least 6 characters."
    };

    return messages[error.code] || "We couldn't complete that request. Please try again.";
}

loginTab.addEventListener("click", () => setMode(false));
registerTab.addEventListener("click", () => setMode(true));
switchModeButton.addEventListener("click", () => setMode(!isRegisterMode));

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    message.textContent = "";

    if (isRegisterMode && passwordInput.value !== confirmPasswordInput.value) {
        message.textContent = "Your passwords don't match.";
        confirmPasswordInput.focus();
        return;
    }

    if (isRegisterMode && /\s/.test(usernameInput.value)) {
        message.textContent = "Username must not contain spaces.";
        usernameInput.focus();
        return;
    }

    const registering = isRegisterMode;
    submitButton.disabled = true;
    submitButton.textContent = registering ? "Creating account..." : "Logging in...";

    try {
        const { auth, authModule, firestore, firestoreModule } = await getFirebaseServices();
        await auth.authStateReady();
        const currentUser = auth.currentUser;
        let credential;
        if (registering && currentUser && currentUser.isAnonymous) {
            const emailCredential = authModule.EmailAuthProvider.credential(
                emailInput.value.trim(),
                passwordInput.value
            );
            credential = await authModule.linkWithCredential(currentUser, emailCredential);
            await firestoreModule.deleteDoc(
                firestoreModule.doc(firestore, "guestAccounts", currentUser.uid)
            );
        } else if (registering) {
            credential = await authModule.createUserWithEmailAndPassword(
                auth,
                emailInput.value.trim(),
                passwordInput.value
            );
        } else {
            credential = await authModule.signInWithEmailAndPassword(
                auth,
                emailInput.value.trim(),
                passwordInput.value
            );
        }

        if (registering) {
            await authModule.updateProfile(credential.user, {
                displayName: usernameInput.value
            });
        }

        message.textContent = registering
            ? `Account created for ${credential.user.email}. Your username is ${credential.user.displayName}.`
            : `You're logged in as ${credential.user.email}.`;
        form.reset();
    } catch (error) {
        console.error("Account authentication failed:", error);
        message.textContent = getErrorMessage(error);
    } finally {
        submitButton.disabled = false;
        submitButton.textContent = isRegisterMode ? "Create account" : "Login";
    }
});

usernameInput.addEventListener("input", () => {
    usernameInput.setCustomValidity(/\s/.test(usernameInput.value)
        ? "Username must not contain spaces."
        : "");
});

setMode(false);

if (new URLSearchParams(window.location.search).get("mode") === "register") {
    setMode(true);
}
