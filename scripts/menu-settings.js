const STORAGE_KEY = "tetris.preferences";
const MAX_IMAGE_SIZE = 1024 * 1024;
const MAX_STORAGE_CHARS = 2 * 1024 * 1024;
const actions = [
    { id: "left", label: "Move left", defaults: ["ArrowLeft"] },
    { id: "right", label: "Move right", defaults: ["ArrowRight"] },
    { id: "softDrop", label: "Soft drop", defaults: ["ArrowDown"] },
    { id: "rotateCW", label: "Rotate clockwise", defaults: ["ArrowUp", "KeyX"] },
    { id: "rotate180", label: "Rotate 180°", defaults: ["KeyA"] },
    { id: "rotateCCW", label: "Rotate counterclockwise", defaults: ["KeyZ"] },
    { id: "hardDrop", label: "Hard drop", defaults: ["Space"] },
    { id: "hold", label: "Hold piece", defaults: ["KeyC", "ShiftLeft", "ShiftRight"] }
];
const defaults = {
    handling: { das: 8, arr: 0.6, softDropMultiplier: 50 },
    zen: {
        gravityFrames: 60,
        garbageTimerEnabled: false,
        garbageTimerSeconds: 30,
        garbageLinesEnabled: false,
        garbageLines: 10,
        garbageMessiness: 50,
        backfireEnabled: false,
        backfireMultiplier: 1
    },
    keybindings: Object.fromEntries(actions.map(({ id, defaults: keys }) => [id, keys])),
    assets: { spriteSheet: "", spriteSheetOrientation: "horizontal", background: "" }
};

const dialog = document.getElementById("settingsDialog");
const status = document.getElementById("settingsStatus");
const keybindingsList = document.getElementById("keybindingsList");
let preferences = loadPreferences();
let captureAction = null;

function loadPreferences() {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (!stored) return structuredClone(defaults);

        const parsed = JSON.parse(stored);
        return {
            ...defaults,
            handling: { ...defaults.handling, ...(parsed.handling || {}) },
            zen: { ...defaults.zen, ...(parsed.zen || {}) },
            keybindings: Object.fromEntries(actions.map(({ id, defaults: keys }) => [
                id,
                Array.isArray(parsed.keybindings && parsed.keybindings[id])
                    ? [...new Set(parsed.keybindings[id].filter(key => typeof key === "string"))]
                    : [...keys]
            ])),
            assets: { ...defaults.assets, ...(parsed.assets || {}) }
        };
    } catch (error) {
        console.error("Unable to load saved game settings.", error);
        status.textContent = "Saved settings could not be read. Defaults are being used.";
        return structuredClone(defaults);
    }
}

function savePreferences() {
    try {
        const serialized = JSON.stringify(preferences);
        if (serialized.length > MAX_STORAGE_CHARS) {
            status.textContent = "Saved images exceed browser storage capacity. Remove an image and try again.";
            return false;
        }
        localStorage.setItem(STORAGE_KEY, serialized);
        status.textContent = "Settings saved.";
        return true;
    } catch (error) {
        console.error("Unable to save game settings.", error);
        status.textContent = "Could not save settings. Browser storage may be full or unavailable.";
        return false;
    }
}

function keyLabel(code) {
    if (code === "Space") return "Space";
    if (code.startsWith("Arrow")) return code.slice(5);
    if (code.startsWith("Key")) return code.slice(3);
    if (code.startsWith("Digit")) return code.slice(5);
    if (code.startsWith("Numpad")) return `Num ${code.slice(6)}`;
    if (code.startsWith("Shift")) return "Shift";
    if (code.startsWith("Control")) return "Ctrl";
    if (code.startsWith("Alt")) return "Alt";
    if (code.startsWith("Meta")) return "Meta";
    return code;
}

function renderKeybindings() {
    keybindingsList.replaceChildren();
    for (const { id, label } of actions) {
        const row = document.createElement("div");
        row.className = "keybinding-row";
        const actionLabel = document.createElement("span");
        actionLabel.textContent = label;
        const keys = document.createElement("div");
        keys.className = "keybinding-keys";

        for (const code of preferences.keybindings[id]) {
            const chip = document.createElement("span");
            chip.className = "keybinding-chip";
            const text = document.createElement("span");
            text.textContent = keyLabel(code);
            const remove = document.createElement("button");
            remove.type = "button";
            remove.textContent = "×";
            remove.setAttribute("aria-label", `Remove ${keyLabel(code)} from ${label}`);
            remove.addEventListener("click", () => {
                preferences.keybindings[id] = preferences.keybindings[id].filter(key => key !== code);
                savePreferences();
                renderKeybindings();
            });
            chip.append(text, remove);
            keys.appendChild(chip);
        }

        const addButton = document.createElement("button");
        addButton.type = "button";
        addButton.textContent = captureAction === id ? "Press a key…" : "Add key";
        addButton.dataset.bindAction = id;
        addButton.addEventListener("click", () => {
            captureAction = id;
            renderKeybindings();
            status.textContent = `Press a key to add it to ${label}. Press Escape to cancel.`;
            keybindingsList.querySelector(`[data-bind-action="${id}"]`).focus();
        });
        row.append(actionLabel, keys, addButton);
        keybindingsList.appendChild(row);
    }
}

function spriteSheetFits(image, orientation) {
    const sourceSize = orientation === "horizontal" ? image.naturalHeight : image.naturalWidth;
    const availableLength = orientation === "horizontal" ? image.naturalWidth : image.naturalHeight;
    const spriteCount = 8;
    const spacing = availableLength - spriteCount * sourceSize;
    const paddedSourceSize = sourceSize - 2;
    const paddedSpacing = availableLength - spriteCount * paddedSourceSize;
    if (paddedSourceSize > 0 && paddedSpacing === spriteCount + 1) return true;
    if (sourceSize <= 0 || spacing < 0) return false;
    const gap = Math.floor(spacing / (spriteCount - 1));
    return spriteCount * sourceSize + (spriteCount - 1) * gap <= availableLength;
}

function storeImage(file, asset) {
    if (!file) return;
    if ((file.type && !file.type.startsWith("image/")) || file.size > MAX_IMAGE_SIZE) {
        status.textContent = file.size > MAX_IMAGE_SIZE
            ? "Images must be 1 MiB or smaller."
            : "Choose a valid image file.";
        return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
        console.error("Unable to read selected image.", reader.error);
        status.textContent = "The selected image could not be read.";
    };
    reader.onload = () => {
        const data = String(reader.result);
        if (asset !== "spriteSheet") {
            preferences.assets.background = data;
            savePreferences();
            return;
        }

        const image = new Image();
        image.onload = () => {
            if (!spriteSheetFits(image, preferences.assets.spriteSheetOrientation)) {
                status.textContent = "That image does not contain eight square sprites in the selected direction.";
                return;
            }
            preferences.assets.spriteSheet = data;
            savePreferences();
        };
        image.onerror = () => {
            status.textContent = "The selected file is not a usable image.";
        };
        image.src = data;
    };
    reader.readAsDataURL(file);
}

const settingsTabs = [
    { button: document.getElementById("handlingTab"), panel: document.getElementById("handlingPanel") },
    { button: document.getElementById("keybindingsTab"), panel: document.getElementById("keybindingsPanel") },
    { button: document.getElementById("appearanceTab"), panel: document.getElementById("appearancePanel") }
];

for (const tab of settingsTabs) {
    tab.button.addEventListener("click", () => {
        for (const candidate of settingsTabs) {
            const selected = candidate.button === tab.button;
            candidate.button.setAttribute("aria-selected", String(selected));
            candidate.panel.hidden = !selected;
        }
    });
}

for (const setting of [
    { input: document.getElementById("dasInput"), name: "das", min: 0, max: 60 },
    { input: document.getElementById("arrInput"), name: "arr", min: 0.1, max: 10 },
    { input: document.getElementById("softDropInput"), name: "softDropMultiplier", min: 1, max: 100 }
]) {
    setting.input.value = String(preferences.handling[setting.name]);
    setting.input.addEventListener("change", () => {
        const value = setting.input.valueAsNumber;
        if (!Number.isFinite(value) || value < setting.min || value > setting.max) {
            setting.input.value = String(preferences.handling[setting.name]);
            status.textContent = `Enter a value between ${setting.min} and ${setting.max}.`;
            return;
        }
        preferences.handling[setting.name] = value;
        savePreferences();
    });
}

const orientationSelect = document.getElementById("spriteSheetSelect");
orientationSelect.value = preferences.assets.spriteSheetOrientation;
orientationSelect.addEventListener("change", () => {
    preferences.assets.spriteSheetOrientation = orientationSelect.value;
    savePreferences();
});

for (const asset of ["spriteSheet", "background"]) {
    document.getElementById(asset === "spriteSheet" ? "spriteSheetInput" : "backgroundImageInput")
        .addEventListener("change", event => {
            storeImage(event.target.files[0], asset);
            event.target.value = "";
        });
}

dialog.addEventListener("click", event => {
    if (event.target === dialog) {
        dialog.close();
        return;
    }

    const resetButton = event.target.closest("[data-reset-asset]");
    if (resetButton) {
        preferences.assets[resetButton.dataset.resetAsset] = "";
        savePreferences();
    }
});

document.querySelector("[data-open-settings]").addEventListener("click", () => dialog.showModal());
document.getElementById("closeSettingsButton").addEventListener("click", () => dialog.close());
dialog.addEventListener("cancel", event => {
    if (captureAction) {
        event.preventDefault();
        captureAction = null;
        renderKeybindings();
        status.textContent = "Key capture cancelled.";
    }
});

window.addEventListener("keydown", event => {
    if (!captureAction && event.code === "Escape" && dialog.open) {
        event.preventDefault();
        dialog.close();
        return;
    }
    if (!captureAction) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.code === "Escape") {
        captureAction = null;
        renderKeybindings();
        status.textContent = "Key capture cancelled.";
        return;
    }
    if (!event.code || event.code === "Unidentified") {
        status.textContent = "That key cannot be bound. Try another key.";
        return;
    }

    const keys = preferences.keybindings[captureAction];
    if (!keys.includes(event.code)) keys.push(event.code);
    captureAction = null;
    savePreferences();
    renderKeybindings();
}, true);

renderKeybindings();
