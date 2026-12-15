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
const gameModeDescription = document.getElementById("gameModeDescription");
const lineActionElement = document.getElementById("lineAction");
const spinActionElement = document.getElementById("spinAction");
const comboActionElement = document.getElementById("combo");
const b2bActionElement = document.getElementById("b2bCounter");
const perfectClearElement = document.getElementById("perfectClear");
const scoreActionElement = document.getElementById("scoreAction");
const backfireQueueElement = document.getElementById("backfireQueue");
const backfireQueueCanvas = document.getElementById("backfireQueueCanvas");
const backfireQueueContext = backfireQueueCanvas.getContext("2d");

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
let remainingTSD = 40;
let remainingTimeMs = BLITZ_DURATION_MS;
let elapsedTimeMs = 0;
let cheeseEnteredLines = 0;
let cheeseClearedLines = 0;
let cheeseRefillPending = false;
let zenGarbageTimerAccumulatorMs = 0;
let pendingBackfireLines = 0;
let pendingGarbageHoles = [];
let alignedGarbageHole = null;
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
    } else if (currentGameMode.id === "CHSE") {
        linesElement.textContent = String(Math.max(0, 40 - cheeseClearedLines));
    } else {
        linesElement.textContent = String(lines);
    }
    const displayedTimeMs = currentGameMode.id === "Bltz" ? remainingTimeMs : elapsedTimeMs;
    const totalSeconds = gamePreferences.display.showMilliseconds
        ? Math.floor(displayedTimeMs / 1000)
        : currentGameMode.id === "Bltz"
            ? Math.ceil(displayedTimeMs / 1000)
            : Math.floor(displayedTimeMs / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = String(totalSeconds % 60).padStart(2, "0");
    if (gamePreferences.display.showMilliseconds) {
        const milliseconds = String(Math.floor(displayedTimeMs) % 1000).padStart(3, "0");
        timeElement.textContent = `${minutes}:${seconds}.${milliseconds}`;
    } else {
        timeElement.textContent = `${minutes}:${seconds}`;
    }
    levelElement.textContent = String(level);
}

function renderBackfireQueue() {
    const visible = currentGameMode.id === "ZEN" && gamePreferences.zen.backfireEnabled;
    document.querySelector(".game").classList.toggle("has-backfire-queue", visible);
    backfireQueueElement.hidden = !visible;
    backfireQueueContext.clearRect(0, 0, backfireQueueCanvas.width, backfireQueueCanvas.height);
    backfireQueueContext.fillStyle = "#080a0f";
    backfireQueueContext.fillRect(0, 0, backfireQueueCanvas.width, backfireQueueCanvas.height);
    backfireQueueCanvas.setAttribute(
        "aria-label",
        `${pendingBackfireLines} queued backfire garbage ${pendingBackfireLines === 1 ? "line" : "lines"}`
    );

    if (!visible) return;
    const visibleLines = Math.min(pendingBackfireLines, VISIBLE_ROWS);
    for (let index = 0; index < visibleLines; index++) {
        drawCell(backfireQueueContext, 0, VISIBLE_ROWS - index - 1, "G", CELL_SIZE);
    }
    if (pendingBackfireLines > VISIBLE_ROWS) {
        backfireQueueContext.fillStyle = "#ffffff";
        backfireQueueContext.font = "bold 12px Arial, Helvetica, sans-serif";
        backfireQueueContext.textAlign = "center";
        backfireQueueContext.textBaseline = "top";
        backfireQueueContext.fillText(`+${pendingBackfireLines - VISIBLE_ROWS}`, CELL_SIZE / 2, 2);
    }
}

function handleGameMode(event) {
    if (event.type === "timerTick") {
        elapsedTimeMs += event.elapsed;
        if (currentGameMode.id === "Bltz") {
            remainingTimeMs = Math.max(0, remainingTimeMs - event.elapsed);
        }
        if (currentGameMode.id === "ZEN" &&
            gamePreferences.zen.garbageTimerEnabled) {
            zenGarbageTimerAccumulatorMs += event.elapsed;
            const intervalMs = gamePreferences.zen.garbageTimerSeconds * 1000;
            if (zenGarbageTimerAccumulatorMs >= intervalMs) {
                zenGarbageTimerAccumulatorMs %= intervalMs;
                addGarbageLines(gamePreferences.zen.garbageLines);
            }
        }
        updateStats();
        return currentGameMode.id === "Bltz" && remainingTimeMs === 0 ? "Time Up" : null;
    }

    if (event.type !== "lineClear") return null;

    if (currentGameMode.id === "CHSE") {
        if (event.garbageCleared > 0) {
            cheeseClearedLines += event.garbageCleared;
            cheeseRefillPending = true;
        }

        if (cheeseRefillPending && event.cleared === 0) {
            if (cheeseEnteredLines < 40) {
                const currentGarbageLines = countGarbageRowsOnBoard();
                const refillToTen = Math.max(0, 10 - currentGarbageLines);
                const batchSize = Math.min(refillToTen, 40 - cheeseEnteredLines);
                addGarbageLines(batchSize);
                cheeseEnteredLines += batchSize;
            }
            cheeseRefillPending = false;
        }

        updateStats();
        return cheeseClearedLines >= 40 ? "Finish" : null;
    }

    if (currentGameMode.id === "40L") {
        remainingLines -= event.cleared;
        updateStats();
        return remainingLines <= 0 ? "Finish" : null;
    }

    if (currentGameMode.id === "20G") {
        return lines >= 40 ? "Finish" : null;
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
    currentGameMode = Object.values(gameModes).find(mode => mode.id === gameModeSelect.value);
    if (!currentGameMode) {
        throw new Error(`Unknown game mode: ${gameModeSelect.value}`);
    }
    gameModeDescription.textContent = currentGameMode.description;
    linesLabel.textContent = currentGameMode.id === "40L" ? "Remaining lines" :
        currentGameMode.id === "20TSD" ? "Remaining TSD" :
        currentGameMode.id === "CHSE" ? "Remaining garbage" :
            "Lines";
    levelStat.hidden = ["40L", "20G", "20TSD", "CHSE", "ZEN"].includes(currentGameMode.id);
    updateStats();
    renderGarbageHoleIndicator();
    renderBackfireQueue();
}

