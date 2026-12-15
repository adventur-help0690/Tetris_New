// =================================================================================
// Player preferences
// =================================================================================

const PREFERENCES_STORAGE_KEY = "tetris.preferences";
const MAX_IMAGE_FILE_SIZE = 1024 * 1024;
const MAX_PREFERENCES_STORAGE_CHARS = 2 * 1024 * 1024;
const SPRITE_ORDER = { Z: 0, L: 1, O: 2, S: 3, I: 4, J: 5, T: 6, G: 7 };
const DEFAULT_PREFERENCES = {
    handling: {
        das: DAS_FRAMES,
        arr: ARR_FRAMES,
        softDropMultiplier: SDF_MULTIPLIER
    },
    display: {
        showMilliseconds: true
    },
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
    keybindings: {
        left: ["ArrowLeft"],
        right: ["ArrowRight"],
        softDrop: ["ArrowDown"],
        rotateCW: ["ArrowUp", "KeyX"],
        rotate180: ["KeyA"],
        rotateCCW: ["KeyZ"],
        hardDrop: ["Space"],
        hold: ["KeyC", "ShiftLeft", "ShiftRight"]
    },
    assets: {
        spriteSheet: "",
        spriteSheetOrientation: "horizontal",
        background: ""
    }
};
const KEYBINDING_ACTIONS = [
    { id: "left", label: "Move left" },
    { id: "right", label: "Move right" },
    { id: "softDrop", label: "Soft drop" },
    { id: "rotateCW", label: "Rotate clockwise" },
    { id: "rotate180", label: "Rotate 180°" },
    { id: "rotateCCW", label: "Rotate counterclockwise" },
    { id: "hardDrop", label: "Hard drop" },
    { id: "hold", label: "Hold piece" }
];
const PIECE_TYPES = ["I", "J", "L", "O", "S", "T", "Z"];
let gamePreferences = {
    handling: { ...DEFAULT_PREFERENCES.handling },
    display: { ...DEFAULT_PREFERENCES.display },
    zen: { ...DEFAULT_PREFERENCES.zen },
    keybindings: Object.fromEntries(KEYBINDING_ACTIONS.map(({ id }) =>
        [id, [...DEFAULT_PREFERENCES.keybindings[id]]]
    )),
    assets: { spriteSheet: "", spriteSheetOrientation: "horizontal", background: "" }
};
let pieceSpriteSheetImage = null;
let customBackgroundImage = null;
let captureBindingAction = null;

function showPreferencesStatus(message) {
    const status = document.getElementById("settingsStatus");
    if (status) status.textContent = message;
}

function persistPreferences() {
    try {
        const serialized = JSON.stringify(gamePreferences);
        if (serialized.length > MAX_PREFERENCES_STORAGE_CHARS) {
            showPreferencesStatus("Saved images exceed browser storage capacity. Remove an image and try again.");
            return false;
        }
        localStorage.setItem(PREFERENCES_STORAGE_KEY, serialized);
        showPreferencesStatus("Settings saved.");
        return true;
    } catch (error) {
        console.error("Unable to save game settings.", error);
        showPreferencesStatus("Could not save settings. Browser storage may be full or unavailable.");
        return false;
    }
}

function loadPreferences() {
    let stored;
    try {
        stored = localStorage.getItem(PREFERENCES_STORAGE_KEY);
    } catch (error) {
        console.error("Unable to read game settings.", error);
        showPreferencesStatus("Could not read saved settings. Using defaults.");
        return;
    }
    if (!stored) return;

    try {
        const parsed = JSON.parse(stored);
        if (parsed.handling && typeof parsed.handling === "object") {
            for (const [name, fallback] of Object.entries(DEFAULT_PREFERENCES.handling)) {
                const value = Number(parsed.handling[name]);
                const max = name === "arr" ? 10 : name === "das" ? 60 : 100;
                const min = name === "das" ? 0 : name === "arr" ? 0.1 : 1;
                if (Number.isFinite(value) && value >= min && value <= max) {
                    gamePreferences.handling[name] = value;
                } else if (parsed.handling[name] !== undefined) {
                    console.error(`Ignoring invalid saved handling preference: ${name}`);
                    showPreferencesStatus("Some saved settings were invalid and have been reset.");
                }
                if (parsed.handling[name] === undefined) gamePreferences.handling[name] = fallback;
            }
        }
        if (parsed.display && typeof parsed.display === "object" &&
            typeof parsed.display.showMilliseconds === "boolean") {
            gamePreferences.display.showMilliseconds = parsed.display.showMilliseconds;
        }
        if (parsed.zen && typeof parsed.zen === "object") {
            const integerRules = {
                gravityFrames: [1, 60],
                garbageTimerSeconds: [1, 3600],
                garbageLines: [1, 20],
                garbageMessiness: [0, 100]
            };
            for (const [name, fallback] of Object.entries(DEFAULT_PREFERENCES.zen)) {
                if (typeof fallback === "boolean") {
                    if (typeof parsed.zen[name] === "boolean") {
                        gamePreferences.zen[name] = parsed.zen[name];
                    }
                } else if (integerRules[name]) {
                    const value = Number(parsed.zen[name]);
                    const [min, max] = integerRules[name];
                    if (Number.isInteger(value) && value >= min && value <= max) {
                        gamePreferences.zen[name] = value;
                    }
                } else if (name === "backfireMultiplier") {
                    const value = Number(parsed.zen[name]);
                    if (Number.isFinite(value) && value >= 0 && value <= 10) {
                        gamePreferences.zen[name] = value;
                    }
                }
            }
        }
        if (parsed.keybindings && typeof parsed.keybindings === "object") {
            for (const { id } of KEYBINDING_ACTIONS) {
                const keys = parsed.keybindings[id];
                if (Array.isArray(keys) && keys.every(key => typeof key === "string")) {
                    gamePreferences.keybindings[id] = [...new Set(keys)];
                }
            }
        }
        if (parsed.assets && typeof parsed.assets === "object") {
            if (parsed.assets.spriteSheetOrientation === "horizontal" ||
                parsed.assets.spriteSheetOrientation === "vertical") {
                gamePreferences.assets.spriteSheetOrientation = parsed.assets.spriteSheetOrientation;
            }
            if (typeof parsed.assets.spriteSheet === "string" &&
                parsed.assets.spriteSheet.startsWith("data:image/")) {
                gamePreferences.assets.spriteSheet = parsed.assets.spriteSheet;
            }
            if (typeof parsed.assets.background === "string" &&
                parsed.assets.background.startsWith("data:image/")) {
                gamePreferences.assets.background = parsed.assets.background;
            }
        }
    } catch (error) {
        console.error("Unable to parse saved game settings.", error);
        showPreferencesStatus("Saved settings could not be read. Using defaults.");
    }
}

function keyCodeLabel(code) {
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
    const list = document.getElementById("keybindingsList");
    list.replaceChildren();

    for (const { id, label } of KEYBINDING_ACTIONS) {
        const row = document.createElement("div");
        row.className = "keybinding-row";
        const actionLabel = document.createElement("span");
        actionLabel.textContent = label;
        const keys = document.createElement("div");
        keys.className = "keybinding-keys";

        for (const code of gamePreferences.keybindings[id]) {
            const chip = document.createElement("span");
            chip.className = "keybinding-chip";
            const keyLabel = document.createElement("span");
            keyLabel.textContent = keyCodeLabel(code);
            const remove = document.createElement("button");
            remove.type = "button";
            remove.textContent = "×";
            remove.setAttribute("aria-label", `Remove ${keyCodeLabel(code)} from ${label}`);
            remove.addEventListener("click", () => {
                gamePreferences.keybindings[id] =
                    gamePreferences.keybindings[id].filter(value => value !== code);
                persistPreferences();
                renderKeybindings();
            });
            chip.append(keyLabel, remove);
            keys.appendChild(chip);
        }

        const addButton = document.createElement("button");
        addButton.type = "button";
        addButton.textContent = captureBindingAction === id ? "Press a key…" : "Add key";
        addButton.dataset.bindAction = id;
        addButton.addEventListener("click", () => {
            captureBindingAction = id;
            renderKeybindings();
            showPreferencesStatus(`Press a key to add it to ${label}. Press Escape to cancel.`);
            list.querySelector(`[data-bind-action="${id}"]`).focus();
        });
        row.append(actionLabel, keys, addButton);
        list.appendChild(row);
    }
}

function capturePreferenceKey(event) {
    if (!captureBindingAction) return false;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.code === "Escape") {
        captureBindingAction = null;
        renderKeybindings();
        showPreferencesStatus("Key capture cancelled.");
        return true;
    }
    if (!event.code || event.code === "Unidentified") {
        showPreferencesStatus("That key cannot be bound. Try another key.");
        return true;
    }

    const keys = gamePreferences.keybindings[captureBindingAction];
    if (!keys.includes(event.code)) keys.push(event.code);
    captureBindingAction = null;
    persistPreferences();
    renderKeybindings();
    return true;
}

function isPreferenceKeyBound(action, code) {
    return gamePreferences.keybindings[action].includes(code);
}

function getPieceSprite(type) {
    const image = pieceSpriteSheetImage;
    if (!image) return null;
    const isHorizontal = gamePreferences.assets.spriteSheetOrientation === "horizontal";
    const metrics = getSpriteSheetMetrics(image, gamePreferences.assets.spriteSheetOrientation);
    if (!metrics) return null;
    const index = SPRITE_ORDER[type];
    if (index === undefined) return null;
    const stride = metrics.sourceSize + metrics.gap;
    const sourceX = isHorizontal ? metrics.offset + index * stride : metrics.crossOffset;
    const sourceY = isHorizontal ? metrics.crossOffset : metrics.offset + index * stride;
    if (sourceX + metrics.sourceSize > image.naturalWidth ||
        sourceY + metrics.sourceSize > image.naturalHeight) {
        return null;
    }
    return {
        image,
        sourceX,
        sourceY,
        sourceWidth: metrics.sourceSize,
        sourceHeight: metrics.sourceSize
    };
}

function getSpriteSheetMetrics(image, orientation) {
    const sourceSize = orientation === "horizontal" ? image.naturalHeight : image.naturalWidth;
    const spriteCount = Object.keys(SPRITE_ORDER).length;
    const availableLength = orientation === "horizontal" ? image.naturalWidth : image.naturalHeight;
    const spacing = availableLength - spriteCount * sourceSize;
    const paddedSourceSize = sourceSize - 2;
    const paddedSpacing = availableLength - spriteCount * paddedSourceSize;
    if (paddedSourceSize > 0 && paddedSpacing === spriteCount + 1) {
        return { sourceSize: paddedSourceSize, gap: 1, offset: 1, crossOffset: 1 };
    }
    if (sourceSize <= 0 || spacing < 0) return null;
    if (spacing === spriteCount + 1) {
        return { sourceSize, gap: 1, offset: 1, crossOffset: 0 };
    }
    const gap = Math.floor(spacing / (spriteCount - 1));
    const requiredLength = spriteCount * sourceSize + (spriteCount - 1) * gap;
    if (requiredLength > availableLength) return null;
    return { sourceSize, gap, offset: 0, crossOffset: 0 };
}

function spriteSheetFits(image, orientation) {
    return getSpriteSheetMetrics(image, orientation) !== null;
}

function loadCustomImage(data, onLoad, description) {
    if (!data) {
        onLoad(null);
        return;
    }
    const image = new Image();
    image.onload = () => onLoad(image);
    image.onerror = () => {
        console.error(`Unable to load saved ${description} image.`);
        showPreferencesStatus(`The saved ${description} image could not be loaded.`);
    };
    image.src = data;
}

function refreshAppearance() {
    applyPageBackground();
    if (typeof render === "function") render();
    if (typeof renderHold === "function") renderHold();
    if (typeof renderNext === "function") renderNext();
}

function applyPageBackground() {
    document.body.style.backgroundImage = customBackgroundImage
        ? `url("${customBackgroundImage.src}")`
        : "";
}

function saveImageFile(file, assetType) {
    if (!file) return;
    if (file.type && !file.type.startsWith("image/")) {
        showPreferencesStatus("Choose a valid image file.");
        return;
    }
    if (file.size > MAX_IMAGE_FILE_SIZE) {
        showPreferencesStatus("Images must be 1 MiB or smaller.");
        return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
        console.error("Unable to read selected image.", reader.error);
        showPreferencesStatus("The selected image could not be read.");
    };
    reader.onload = () => {
        const data = String(reader.result);
        const image = new Image();
        image.onload = () => {
            if (assetType === "spriteSheet" &&
                !spriteSheetFits(image, gamePreferences.assets.spriteSheetOrientation)) {
                showPreferencesStatus("That image is too small for eight square sprites in the selected direction.");
                return;
            }
            if (assetType === "spriteSheet") {
                gamePreferences.assets.spriteSheet = data;
                pieceSpriteSheetImage = image;
            } else if (assetType === "background") {
                gamePreferences.assets.background = data;
                customBackgroundImage = image;
            }
            persistPreferences();
            refreshAppearance();
        };
        image.onerror = () => showPreferencesStatus("The selected file is not a usable image.");
        image.src = data;
    };
    reader.readAsDataURL(file);
}

function resetAppearance(assetType) {
    if (assetType === "spriteSheet") {
        gamePreferences.assets.spriteSheet = "";
        pieceSpriteSheetImage = null;
    } else if (assetType === "background") {
        gamePreferences.assets.background = "";
        customBackgroundImage = null;
    }
    persistPreferences();
    refreshAppearance();
}

function initializePreferences() {
    loadPreferences();
    const spriteSheetSelect = document.getElementById("spriteSheetSelect");
    spriteSheetSelect.value = gamePreferences.assets.spriteSheetOrientation;
    spriteSheetSelect.addEventListener("change", () => {
        const orientation = spriteSheetSelect.value;
        if (pieceSpriteSheetImage && !spriteSheetFits(pieceSpriteSheetImage, orientation)) {
            spriteSheetSelect.value = gamePreferences.assets.spriteSheetOrientation;
            showPreferencesStatus("The uploaded sheet does not fit that direction. Upload a matching sheet first.");
            return;
        }
        gamePreferences.assets.spriteSheetOrientation = orientation;
        persistPreferences();
        refreshAppearance();
    });
    const dasInput = document.getElementById("dasInput");
    const arrInput = document.getElementById("arrInput");
    const softDropInput = document.getElementById("softDropInput");
    const handlingInputs = [
        { input: dasInput, name: "das", min: 0, max: 60 },
        { input: arrInput, name: "arr", min: 0.1, max: 10 },
        { input: softDropInput, name: "softDropMultiplier", min: 1, max: 100 }
    ];
    for (const { input, name } of handlingInputs) {
        input.value = String(gamePreferences.handling[name]);
        input.addEventListener("change", () => {
            const value = input.valueAsNumber;
            const { min, max } = handlingInputs.find(setting => setting.name === name);
            if (!Number.isFinite(value) || value < min || value > max) {
                input.value = String(gamePreferences.handling[name]);
                showPreferencesStatus(`Enter a value between ${min} and ${max}.`);
                return;
            }
            gamePreferences.handling[name] = value;
            persistPreferences();
        });
    }

    const showMillisecondsInput = document.getElementById("showMillisecondsInput");
    showMillisecondsInput.checked = gamePreferences.display.showMilliseconds;
    showMillisecondsInput.addEventListener("change", () => {
        gamePreferences.display.showMilliseconds = showMillisecondsInput.checked;
        persistPreferences();
        updateStats();
    });

    const zenGravityInput = document.getElementById("zenGravityInput");
    const zenGarbageTimerEnabled = document.getElementById("zenGarbageTimerEnabled");
    const zenGarbageTimerInput = document.getElementById("zenGarbageTimerInput");
    const zenGarbageLinesEnabled = document.getElementById("zenGarbageLinesEnabled");
    const zenGarbageLinesInput = document.getElementById("zenGarbageLinesInput");
    const zenGarbageMessinessInput = document.getElementById("zenGarbageMessinessInput");
    const zenBackfireEnabled = document.getElementById("zenBackfireEnabled");
    const zenBackfireMultiplierInput = document.getElementById("zenBackfireMultiplierInput");
    zenGravityInput.value = String(gamePreferences.zen.gravityFrames);
    zenGarbageTimerEnabled.checked = gamePreferences.zen.garbageTimerEnabled;
    zenGarbageTimerInput.value = String(gamePreferences.zen.garbageTimerSeconds);
    zenGarbageLinesEnabled.checked = gamePreferences.zen.garbageLinesEnabled;
    zenGarbageLinesInput.value = String(gamePreferences.zen.garbageLines);
    zenGarbageMessinessInput.value = String(gamePreferences.zen.garbageMessiness);
    zenBackfireEnabled.checked = gamePreferences.zen.backfireEnabled;
    zenBackfireMultiplierInput.value = String(gamePreferences.zen.backfireMultiplier);

    const zenNumberInputs = [
        { input: zenGravityInput, name: "gravityFrames", min: 1, max: 60, integer: true },
        { input: zenGarbageTimerInput, name: "garbageTimerSeconds", min: 1, max: 3600, integer: true },
        { input: zenGarbageLinesInput, name: "garbageLines", min: 1, max: 20, integer: true },
        { input: zenGarbageMessinessInput, name: "garbageMessiness", min: 0, max: 100, integer: true },
        { input: zenBackfireMultiplierInput, name: "backfireMultiplier", min: 0, max: 10, integer: false }
    ];

    window.commitZenPreferences = function () {
        let changed = false;
        let invalid = false;
        for (const { input, name, min, max, integer } of zenNumberInputs) {
            const value = input.valueAsNumber;
            if (!Number.isFinite(value) || (integer && !Number.isInteger(value)) || value < min || value > max) {
                input.value = String(gamePreferences.zen[name]);
                invalid = true;
                continue;
            }
            if (gamePreferences.zen[name] !== value) {
                gamePreferences.zen[name] = value;
                changed = true;
            }
        }
        if (gamePreferences.zen.garbageTimerEnabled !== zenGarbageTimerEnabled.checked) {
            gamePreferences.zen.garbageTimerEnabled = zenGarbageTimerEnabled.checked;
            changed = true;
        }
        if (gamePreferences.zen.garbageLinesEnabled !== zenGarbageLinesEnabled.checked) {
            gamePreferences.zen.garbageLinesEnabled = zenGarbageLinesEnabled.checked;
            changed = true;
        }
        if (gamePreferences.zen.backfireEnabled !== zenBackfireEnabled.checked) {
            gamePreferences.zen.backfireEnabled = zenBackfireEnabled.checked;
            changed = true;
        }
        if (typeof zenGarbageTimerAccumulatorMs !== "undefined") {
            zenGarbageTimerAccumulatorMs = 0;
        }
        if (changed) persistPreferences();
        if (invalid) showPreferencesStatus("Invalid Zen values were reset to their last valid settings.");
        return !invalid;
    };

    const dialog = document.getElementById("settingsDialog");
    const tabs = [
        { button: document.getElementById("handlingTab"), panel: document.getElementById("handlingPanel") },
        { button: document.getElementById("displayTab"), panel: document.getElementById("displayPanel") },
        { button: document.getElementById("keybindingsTab"), panel: document.getElementById("keybindingsPanel") },
        { button: document.getElementById("appearanceTab"), panel: document.getElementById("appearancePanel") },
        { button: document.getElementById("zenTab"), panel: document.getElementById("zenPanel") }
    ];
    for (const tab of tabs) {
        if (tab.button.id === "zenTab" && new URLSearchParams(window.location.search).get("hideZen") === "1") {
            tab.button.hidden = true;
            tab.panel.hidden = true;
            continue;
        }
        tab.button.addEventListener("click", () => {
            for (const candidate of tabs) {
                const selected = candidate === tab;
                candidate.button.setAttribute("aria-selected", String(selected));
                candidate.panel.hidden = !selected;
            }
        });
    }
    document.getElementById("settingsButton").addEventListener("click", () => dialog.showModal());
    document.getElementById("closeSettingsButton").addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => {
        if (new URLSearchParams(window.location.search).get("settings") === "1") {
            window.location.href = "MainMenu.html";
        }
    });
    document.getElementById("spriteSheetInput").addEventListener("change", event => {
        saveImageFile(event.target.files[0], "spriteSheet");
        event.target.value = "";
    });
    document.getElementById("backgroundImageInput").addEventListener("change", event => {
        saveImageFile(event.target.files[0], "background");
        event.target.value = "";
    });
    dialog.addEventListener("click", event => {
        const resetButton = event.target.closest("[data-reset-asset]");
        if (resetButton) resetAppearance(resetButton.dataset.resetAsset);
    });

    renderKeybindings();
    loadCustomImage(gamePreferences.assets.spriteSheet, image => {
        if (!image) return;
        if (!spriteSheetFits(image, gamePreferences.assets.spriteSheetOrientation)) {
            gamePreferences.assets.spriteSheet = "";
            showPreferencesStatus("The saved sprite sheet does not fit its saved direction; using default pieces.");
            return;
        }
        pieceSpriteSheetImage = image;
        refreshAppearance();
    }, "sprite sheet");
    loadCustomImage(gamePreferences.assets.background, image => {
        customBackgroundImage = image;
        refreshAppearance();
    }, "background");
    if (new URLSearchParams(window.location.search).get("settings") === "1") {
        dialog.showModal();
    }
}
