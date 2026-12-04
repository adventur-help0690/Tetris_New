// =================================================================================
// 2. GAME STATE
// =================================================================================

const boardCanvas = document.getElementById("board");
const boardContext = boardCanvas.getContext("2d");
document.documentElement.style.setProperty("--decay-duration", `${DECAY_DURATION_MS}ms`);
const holdCanvas = document.getElementById("hold");
const holdContext = holdCanvas.getContext("2d");
const nextContainer = document.getElementById("next");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const startButton = document.getElementById("startButton");
const scoreElement = document.getElementById("score");
const linesElement = document.getElementById("lines");
const linesLabel = document.getElementById("linesLabel");
const timeElement = document.getElementById("time");
const levelElement = document.getElementById("level");
const levelStat = document.getElementById("levelStat");
const gameModeSelect = document.getElementById("gameMode");
const lineActionElement = document.getElementById("lineAction");
const spinActionElement = document.getElementById("spinAction");
const comboActionElement = document.getElementById("combo");
const b2bActionElement = document.getElementById("b2bCounter");
const perfectClearElement = document.getElementById("perfectClear");
const scoreActionElement = document.getElementById("scoreAction");

let board;
let bag = [];
let queue = [];
let currentPiece = null;
let heldPiece = null;
let startCountdownTimer = null;
let canHold = true;
let score = 0;
let lines = 0;
let lineSendCount = 0;
let lineSendMarginRemaining = 0;
let lineSendPopups = [];
let remainingLines = 40;
let remainingTSD = 20;
let remainingTimeMs = BLITZ_DURATION_MS;
let elapsedTimeMs = 0;
let level = 1;
let comboCount = 0;
let hasPreviousLineClear = false;
let b2bCount = 0;
let running = false;
let previousTime = 0;
let frameAccumulator = 0;
let gravityAccumulator = 0;
let lockTimer = 0;
let lockResets = 0;
let softDrop = false;
let heldDirections = [];
let activeDirection = 0;
let dasElapsed = 0;
let arrElapsed = 0;
let lastActionWasRotation = false;
let lastRotationKickIndex = -1;
function updateStats() {
    scoreElement.textContent = score.toLocaleString();
    if (currentGameMode.id === "40L") {
        linesElement.textContent = String(remainingLines);
    } else if (currentGameMode.id === "20TSD") {
        linesElement.textContent = String(remainingTSD);
    } else {
        linesElement.textContent = String(lines);
    }
    const displayedTimeMs = currentGameMode.id === "Blitz" ? remainingTimeMs : elapsedTimeMs;
    const totalSeconds = currentGameMode.id === "Blitz"
        ? Math.ceil(displayedTimeMs / 1000)
        : Math.floor(displayedTimeMs / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = String(totalSeconds % 60).padStart(2, "0");
    timeElement.textContent = `${minutes}:${seconds}`;
    levelElement.textContent = String(level);
}

function handleGameMode(event) {
    if (event.type === "timerTick") {
        elapsedTimeMs += event.elapsed;
        if (currentGameMode.id === "Blitz") {
            remainingTimeMs = Math.max(0, remainingTimeMs - event.elapsed);
        }
        updateStats();
        return currentGameMode.id === "Blitz" && remainingTimeMs === 0 ? "Time Up" : null;
    }

    if (event.type !== "lineClear") return null;

    if (currentGameMode.id === "40L") {
        remainingLines -= event.cleared;
        updateStats();
        return remainingLines <= 0 ? "Finish" : null;
    }

    if (currentGameMode.id === "20G") {
        return lines >= 20 ? "Finish" : null;
    }

    if (currentGameMode.id === "20TSD") {
        if (event.cleared === 0) return null;
        if (event.cleared !== 2 || event.spin !== "T-spin") {
            return "Game Over";
        }
        remainingTSD -= event.cleared;
        updateStats();
        return remainingTSD <= 0 ? "Finish" : null;
    }

    return null;
}

function handleGameModeSelection() {
    currentGameMode = gameModes[gameModeSelect.value];
    linesLabel.textContent = currentGameMode.id === "40L" ? "Remaining lines" :
        currentGameMode.id === "20TSD" ? "Remaining TSD" :
            "Lines";
    levelStat.hidden = ["40L", "20G", "20TSD"].includes(currentGameMode.id);
    updateStats();
}

