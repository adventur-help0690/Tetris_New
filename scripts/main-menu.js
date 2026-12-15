import { getBestScores } from "./firebase.js";
import { initializeGuestLifecycle } from "./guest-lifecycle.js";

const homeView = document.getElementById("homeView");
const singleplayerView = document.getElementById("singleplayerView");
const modeGrid = document.getElementById("gameModeGrid");
const modeButtons = new Map();

const gameModes = [
    { id: "Endls", name: "Endless", description: "Play indefinitely and try to achieve the highest score." },
    { id: "40L", name: "40 Lines", description: "Clear 40 lines as fast as possible." },
    { id: "Bltz", name: "Blitz", description: "Score as many points as possible in 2 minutes." },
    { id: "20G", name: "20G", description: "Clear 40 lines with increased gravity." },
    { id: "20TSD", name: "20 TSD", description: "Clear 40 lines with T-Spin Doubles only." },
    { id: "CHSE", name: "Cheese Race", description: "Clear 40 lines of garbage with maximum messiness." }
];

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
        window.location.href = `index.html?mode=${encodeURIComponent(mode.id)}&back=MainMenu.html`;
    });
    modeGrid.appendChild(button);
}

initializeGuestLifecycle().then(async () => {
    try {
        const bestScores = await getBestScores();
        for (const [modeId, score] of Object.entries(bestScores)) {
            const button = modeButtons.get(modeId);
            if (!button) continue;

            const personalBest = document.createElement("span");
            personalBest.className = "personal-best";
            personalBest.textContent = `Personal best: ${Number(score).toLocaleString()}`;
            button.appendChild(personalBest);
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
