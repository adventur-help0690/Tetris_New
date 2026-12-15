// =================================================================================
// 9. GAME LOOP
// =================================================================================

function updateFrame() {
    if (!running || !currentPiece) return;
    updateHorizontalHandling();

    if (currentGameMode.id === "20G") {
        while (moveDown()) { }
        gravityAccumulator = 0;
    } else {
        const gravityFrames = currentGameMode.id === "ZEN"
            ? gamePreferences.zen.gravityFrames
            : GRAVITY_FRAMES[Math.min(level - 1, GRAVITY_FRAMES.length - 1)];
        gravityAccumulator += (softDrop ? gamePreferences.handling.softDropMultiplier : 1) / gravityFrames;
        while (gravityAccumulator >= 1) {
            if (moveDown(softDrop)) {
                gravityAccumulator -= 1;
            } else {
                gravityAccumulator = 0;
                break;
            }
        }
    }

    if (isGrounded()) {
        lockTimer += FRAME_MS;
        if (lockTimer >= LOCK_DELAY_MS) lockPiece();
    } else {
        lockTimer = 0;
    }
}

function gameLoop(timestamp) {
    if (!running && lineSendPopups.length === 0 && lineSendMarginRemaining === 0) return;
    if (!previousTime) previousTime = timestamp;
    const elapsed = Math.max(timestamp - previousTime, 0);
    previousTime = timestamp;
    frameAccumulator += Math.min(elapsed, 250);
    updateLineSending(elapsed);

    if (running) {
        const modeOutcome = handleGameMode({ type: "timerTick", elapsed });
        if (modeOutcome) {
            endGame(modeOutcome);
        } else {
            while (frameAccumulator >= FRAME_MS && running) {
                updateFrame();
                frameAccumulator -= FRAME_MS;
            }
        }
    }
    render();
    if (running || lineSendPopups.length > 0 || lineSendMarginRemaining > 0) requestAnimationFrame(gameLoop);
}

// =================================================================================
// 10. GAME CONTROLS
// =================================================================================

function startGame() {
    if (running || startCountdownTimer !== null) return;
    if (typeof commitZenPreferences === "function") commitZenPreferences();
    pendingGarbageHoles = [];
    alignedGarbageHole = null;
    renderGarbageHoleIndicator();
    document.querySelector(".viewport-controls").hidden = true;

    let countdown = COUNTDOWN_SECONDS;
    overlayTitle.textContent = String(countdown);
    startButton.hidden = true;
    startButton.disabled = true;
    gameModeSelect.disabled = true;
    overlay.classList.remove("hidden");

    startCountdownTimer = window.setInterval(() => {
        countdown -= 1;
        if (countdown === 0) {
            window.clearInterval(startCountdownTimer);
            startCountdownTimer = null;
            beginGame();
        } else {
            overlayTitle.textContent = String(countdown);
        }
    }, 1000);
}

function beginGame() {
    if (typeof commitZenPreferences === "function") commitZenPreferences();
    const progressStatus = document.getElementById("progressStatus");
    progressStatus.textContent = "";
    progressStatus.classList.remove("achievement-pb", "achievement-wr");
    document.querySelector(".viewport-controls").hidden = true;
    if (testing) {
        board = generateBoard(testBoard);
        bag = [...testBag];
    } else {
        board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
        bag = [];
    }
    queue = [];
    heldPiece = null;
    canHold = true;
    score = 0;
    lines = 0;
    lineSendCount = 0;
    lineSendMarginRemaining = 0;
    lineSendPopups = [];
    remainingLines = 40;
    remainingTSD = 40;
    remainingTimeMs = BLITZ_DURATION_MS;
    elapsedTimeMs = 0;
    cheeseEnteredLines = 0;
    cheeseClearedLines = 0;
    cheeseRefillPending = false;
    zenGarbageTimerAccumulatorMs = 0;
    pendingBackfireLines = 0;
    b2bCount = 0;
    comboCount = 0;
    hasPreviousLineClear = false;
    level = 1;
    gravityAccumulator = 0;
    lockTimer = 0;
    lockResets = 0;
    frameAccumulator = 0;
    previousTime = 0;
    softDrop = false;
    heldDirections = [];
    activeDirection = 0;
    lastActionWasRotation = false;
    lastRotationKickIndex = -1;
    setActionText(lineActionElement, "");
    setActionText(spinActionElement, "");
    b2bActionElement.classList.remove("action-fade");
    b2bActionElement.style.opacity = "";
    b2bActionElement.style.visibility = "";
    b2bActionElement.textContent = "";
    setActionText(comboActionElement, "");
    setPerfectClear(false);
    setActionText(scoreActionElement, "");
    handleGameModeSelection();
    if (currentGameMode.id === "ZEN" && gamePreferences.zen.garbageLinesEnabled) {
        addGarbageLines(gamePreferences.zen.garbageLines);
        zenGarbageTimerAccumulatorMs = 0;
    }
    if (currentGameMode.id === "CHSE") {
        addGarbageLines(10);
        cheeseEnteredLines = 10;
    }
    fillQueue();
    spawnPiece();
    updateStats();
    renderHold();
    overlay.classList.add("hidden");
    running = true;
    gameModeSelect.disabled = true;
    requestAnimationFrame(gameLoop);
}

function endGame(title = "Game Over") {
    running = false;
    currentPiece = null;
    const completedMode = currentGameMode.id;
    overlayTitle.textContent = title;
    startButton.textContent = "Restart";
    startButton.hidden = false;
    startButton.disabled = false;
    gameModeSelect.disabled = false;
    document.querySelector(".viewport-controls").hidden = false;
    overlay.classList.remove("hidden");
    render();

    let recordType = null;
    if (completedMode === "Bltz" && title === "Time Up") {
        recordType = "score";
    } else if (["40L", "20G", "20TSD", "CHSE"].includes(completedMode) && title === "Finish") {
        recordType = "time";
    }
    if (!recordType) return;

    const recordValue = recordType === "score" ? score : Math.round(elapsedTimeMs);
    const completedModeName = currentGameMode.name;
    import(new URL("scripts/firebase.js", document.baseURI).href)
        .then(({ saveGameRecord }) => saveGameRecord(completedMode, recordValue))
        .then(({ isNewPersonalBest, isNewWorldRecord }) => {
            const status = document.getElementById("progressStatus");
            const formattedValue = recordType === "score"
                ? recordValue.toLocaleString()
                : formatRecordTime(recordValue);
            status.classList.toggle("achievement-wr", isNewWorldRecord);
            status.classList.toggle("achievement-pb", isNewPersonalBest && !isNewWorldRecord);
            if (isNewWorldRecord) {
                status.textContent =
                    `Congratulations! WORLD RECORD! ${completedModeName}: ${formattedValue} — new personal best!`;
            } else if (isNewPersonalBest) {
                status.textContent =
                    `Congratulations on your new personal best! ${completedModeName}: ${formattedValue}`;
            } else {
                status.textContent = "Game progress saved.";
            }
        })
        .catch((error) => {
            console.error("Unable to save game progress.", error);
            document.getElementById("progressStatus").textContent =
                "Game progress couldn't be saved. Check your connection and try again.";
        });
}

function formatRecordTime(milliseconds) {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = String(totalSeconds % 60).padStart(2, "0");
    const remainder = String(milliseconds % 1000).padStart(3, "0");
    return `${minutes}:${seconds}.${remainder}`;
}

const pageParams = new URLSearchParams(window.location.search);
const requestedMode = pageParams.get("mode");
if (requestedMode && [...gameModeSelect.options].some(option => option.value === requestedMode)) {
    gameModeSelect.value = requestedMode;
}

gameModeSelect.addEventListener("change", handleGameModeSelection);
startButton.addEventListener("click", startGame);
window.addEventListener("keydown", handleKeyDown);
window.addEventListener("keydown", event => {
    if (event.key !== "Escape" || document.getElementById("settingsDialog").open) return;
    window.location.href = "index.html";
});
window.addEventListener("keyup", handleKeyUp);
window.addEventListener("blur", () => {
    softDrop = false;
    heldSoftDropKeys = [];
    heldDirections = [];
    activeDirection = 0;
});

board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
initializePreferences();
handleGameModeSelection();
renderBoard();
renderHold();
