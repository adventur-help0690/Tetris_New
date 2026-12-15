import { getGameRecords } from "./firebase.js";
import { initializeGuestLifecycle } from "./guest-lifecycle.js";

const homeView = document.getElementById("homeView");
const singleplayerView = document.getElementById("singleplayerView");
const modeGrid = document.getElementById("gameModeGrid");
const modeButtons = new Map();

const gameModes = [
    { id: "Endls", name: "Endless", description: "Play indefinitely and try to achieve the highest score." },
    { id: "40L", name: "40 Lines", description: "Clear 40 lines as fast as possible.", recordType: "time" },
    { id: "Bltz", name: "Blitz", description: "Score as many points as possible in 2 minutes.", recordType: "score" },
    { id: "20G", name: "20G", description: "Clear 40 lines with increased gravity.", recordType: "time" },
    { id: "20TSD", name: "20 TSD", description: "Clear 40 lines with T-Spin Doubles only.", recordType: "time" },
    { id: "CHSE", name: "Cheese Race", description: "Clear 40 lines of garbage with maximum messiness.", recordType: "time" },
    { id: "ZEN", name: "Zen", description: "Play with customized gravity and garbage settings." }
];

function formatRecordValue(mode, value) {
    if (mode.recordType === "score") return Number(value).toLocaleString();
    const totalMilliseconds = Number(value);
    const totalSeconds = Math.floor(totalMilliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = String(totalSeconds % 60).padStart(2, "0");
    const milliseconds = String(totalMilliseconds % 1000).padStart(3, "0");
    return `${minutes}:${seconds}.${milliseconds}`;
}

function showHome() {
    homeView.hidden = false;
    singleplayerView.hidden = true;
    document.title = "Tetris - Main Menu";
}

function showSingleplayer() {
    homeView.hidden = true;
    singleplayerView.hidden = false;
    document.title = "Tetris - Singleplayer";
}

for (const mode of gameModes) {
    const button = document.createElement("button");
    button.className = "menu-card";
    button.type = "button";
    button.innerHTML = `<span class="card-icon" aria-hidden="true">▦</span>
        <span class="card-title"></span><span class="card-description"></span>`;
    button.querySelector(".card-title").textContent = mode.name;
    button.querySelector(".card-description").textContent = mode.description;
    modeButtons.set(mode.id, button);
    button.addEventListener("click", () => {
        window.location.href = `gameplay.html?mode=${encodeURIComponent(mode.id)}`;
    });
    modeGrid.appendChild(button);
}

initializeGuestLifecycle().then(async () => {
    try {
        const { personalBests, worldRecords } = await getGameRecords();
        for (const mode of gameModes) {
            const button = modeButtons.get(mode.id);
            if (!mode.recordType) {
                const untracked = document.createElement("span");
                untracked.className = "record-untracked";
                untracked.textContent = "Records: Not tracked";
                button.appendChild(untracked);
                continue;
            }

            const personalBest = document.createElement("span");
            personalBest.className = "personal-best";
            personalBest.textContent = personalBests[mode.id] === undefined
                ? "Personal best: None"
                : `Personal best: ${formatRecordValue(mode, personalBests[mode.id])}`;
            button.appendChild(personalBest);

            const worldRecord = document.createElement("span");
            worldRecord.className = "world-record";
            worldRecord.textContent = worldRecords[mode.id] === undefined || worldRecords[mode.id] === null
                ? "World record: None"
                : `World record: ${formatRecordValue(mode, worldRecords[mode.id])}`;
            button.appendChild(worldRecord);
        }
    } catch (error) {
        console.error("Unable to load saved game progress.", error);
    }
});

document.querySelectorAll("[data-open-view]").forEach((button) => {
    button.addEventListener("click", showSingleplayer);
});
document.querySelector("[data-back]").addEventListener("click", showHome);
window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !singleplayerView.hidden) {
        showHome();
    }
});

showHome();
