import { firebaseConfig } from "./firebase-config.js";

const form = document.getElementById("accountForm");
const title = document.getElementById("formTitle");
const description = document.getElementById("formDescription");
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
let authClient;

function setMode(registerMode) {
    isRegisterMode = registerMode;
    const modeTitle = registerMode ? "Create Account" : "Login";

    document.title = modeTitle;
    title.textContent = registerMode ? "Create your account" : "Welcome back";
    description.textContent = registerMode
        ? "Create an account to save your place."
        : "Log in to continue playing.";
    submitButton.textContent = registerMode ? "Create account" : "Login";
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

function isFirebaseConfigured() {
    return ["apiKey", "authDomain", "projectId", "appId"].every((key) => {
        return typeof firebaseConfig[key] === "string" && firebaseConfig[key].trim().length > 0;
    });
}

async function getAuthClient() {
    if (authClient) {
        return authClient;
    }

    const [{ initializeApp }, authModule] = await Promise.all([
        import("https://www.gstatic.com/firebasejs/11.0.0/firebase-app.js"),
        import("https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js")
    ]);

    authClient = {
        auth: authModule.getAuth(initializeApp(firebaseConfig)),
        createUserWithEmailAndPassword: authModule.createUserWithEmailAndPassword,
        signInWithEmailAndPassword: authModule.signInWithEmailAndPassword
    };
    return authClient;
}

function getErrorMessage(error) {
    const messages = {
        "auth/email-already-in-use": "An account already exists for this email.",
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

    if (!isFirebaseConfigured()) {
        message.textContent = "Firebase isn't configured yet. Add your web app settings in scripts/firebase-config.js.";
        return;
    }

    if (isRegisterMode && passwordInput.value !== confirmPasswordInput.value) {
        message.textContent = "Your passwords don't match.";
        confirmPasswordInput.focus();
        return;
    }

    const registering = isRegisterMode;
    submitButton.disabled = true;
    submitButton.textContent = registering ? "Creating account..." : "Logging in...";

    try {
        const client = await getAuthClient();
        const credential = registering
            ? await client.createUserWithEmailAndPassword(client.auth, emailInput.value.trim(), passwordInput.value)
            : await client.signInWithEmailAndPassword(client.auth, emailInput.value.trim(), passwordInput.value);

        message.textContent = registering
            ? `Account created for ${credential.user.email}.`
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

setMode(false);
