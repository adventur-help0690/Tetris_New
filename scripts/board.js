// =================================================================================
// 5. LOCKING & LINE CLEARING
// =================================================================================

function lockPiece() {
    if (!currentPiece) return;

    const cells = pieceCells(currentPiece).map(([cellX, cellY]) => ({
        x: currentPiece.x + cellX,
        y: currentPiece.y + cellY
    }));

    // Top out: a block was forced above the 20-row Buffer Zone.
    const toppedOut = cells.some(({ y }) => y < 0);

    // Lock out: every cell of the piece locks above the Skyline.
    const lockedOut = cells.every(({ y }) => y >= 0 && y < HIDDEN_ROWS);

    if (toppedOut || lockedOut) {
        endGame();
        return;
    }

    const spin = getSpinType(currentPiece);
    const isTSpin = currentPiece.type === "T" && spin !== null;

    for (const { x, y } of cells) {
        if (y >= 0 && y < ROWS) board[y][x] = currentPiece.type;
    }

    const garbageCleared = countGarbageLinesInFullRows();
    const result = clearLines(spin, isTSpin);
    if (result.cleared > 0) recordLineSend(result.sentLines, cells);
    resolveBackfireQueue(result.cleared, result.sentLines);
    showActionText(result.cleared, spin, result.points, result.allClear, currentPiece.type);
    const modeOutcome = handleGameMode({
        type: "lineClear",
        cleared: result.cleared,
        garbageCleared,
        spin
    });
    if (modeOutcome) {
        endGame(modeOutcome);
        return;
    }
    canHold = true;
    renderHold();
    spawnPiece();
}

function spawnPiece() {
    fillQueue();
    currentPiece = makePiece(queue.shift());
    fillQueue();
    gravityAccumulator = 0;
    lockTimer = 0;
    lockResets = 0;
    lastActionWasRotation = false;
    lastRotationKickIndex = -1;
    if (collides(currentPiece)) endGame();
    renderNext();
}

function holdCurrentPiece() {
    if (!currentPiece || !canHold) return;
    const outgoing = currentPiece.type;
    lastActionWasRotation = false;
    lastRotationKickIndex = -1;
    if (heldPiece === null) {
        heldPiece = outgoing;
        spawnPiece();
    } else {
        currentPiece = makePiece(heldPiece);
        heldPiece = outgoing;
        gravityAccumulator = 0;
        lockTimer = 0;
        lockResets = 0;
        if (collides(currentPiece)) endGame();
    }
    canHold = false;
    renderHold();
}

function getGarbageMessiness() {
    if (currentGameMode && currentGameMode.id === "CHSE") {
        return 100;
    }
    if (currentGameMode && currentGameMode.id === "ZEN") {
        return gamePreferences.zen.garbageMessiness;
    }
    return GARBAGE_MESSINESS;
}

function getHoleAboveCheeseRow() {
    if (currentGameMode.id !== "CHSE" || !board || board.length === 0) return null;

    const row = board[board.length - 1];
    if (!row.includes("G")) return null;
    const hole = row.indexOf(null);
    return hole >= 0 ? hole : null;
}

function getRandomGarbageHole(excludedHole = null) {
    const hole = Math.floor(Math.random() * (COLS - (excludedHole === null ? 0 : 1)));
    return excludedHole !== null && hole >= excludedHole ? hole + 1 : hole;
}

function getNextGarbageHole() {
    if (alignedGarbageHole === null) {
        alignedGarbageHole = Math.floor(Math.random() * COLS);
    }
    if (pendingGarbageHoles.length === 0) {
        const messiness = Math.max(0, Math.min(100, getGarbageMessiness()));
        const hole = currentGameMode.id === "CHSE"
            ? getRandomGarbageHole(getHoleAboveCheeseRow())
            : Math.random() * 100 < messiness
                ? Math.floor(Math.random() * COLS)
                : alignedGarbageHole;
        pendingGarbageHoles.push(hole);
    }
    return pendingGarbageHoles[0];
}

function countGarbageLinesInFullRows() {
    return board.filter(row =>
        row.every(cell => cell !== null) && row.includes("G")
    ).length;
}

function countGarbageRowsOnBoard() {
    return board.filter(row => row.includes("G")).length;
}

function resolveBackfireQueue(cleared, sentLines) {
    if (currentGameMode.id !== "ZEN" || !gamePreferences.zen.backfireEnabled) {
        pendingBackfireLines = 0;
        renderBackfireQueue();
        return;
    }

    if (cleared > 0) {
        if (pendingBackfireLines > 0) {
            pendingBackfireLines = Math.max(0, pendingBackfireLines - sentLines);
        } else {
            pendingBackfireLines = Math.floor(sentLines * gamePreferences.zen.backfireMultiplier);
        }
        renderBackfireQueue();
        return;
    }

    if (pendingBackfireLines > 0) {
        const linesToEnter = pendingBackfireLines;
        pendingBackfireLines = 0;
        addGarbageLines(linesToEnter);
    }
    renderBackfireQueue();
}

function addGarbageLines(count) {
    const lineCount = Math.max(0, Math.floor(Number(count) || 0));
    if (lineCount === 0) return;

    for (let i = 0; i < lineCount; i++) {
        let hole = getNextGarbageHole();
        const holeAbove = getHoleAboveCheeseRow();
        if (holeAbove !== null && hole === holeAbove) {
            hole = getRandomGarbageHole(holeAbove);
            pendingGarbageHoles[0] = hole;
        }
        pendingGarbageHoles.shift();
        const garbageRow = Array(COLS).fill("G");
        garbageRow[hole] = null;

        if (board.length > 0) board.shift();
        board.push(garbageRow);
    }

    if (running) render();
}

// =================================================================================
// 6. BOARD ULTILITIES & TEST SETUP
//==================================================================================

function generateBoard(rows) {
    if (rows.length !== VISIBLE_ROWS) {
        throw new Error(`Expected ${VISIBLE_ROWS} rows`);
    }

    return Array.from({ length: ROWS }, (_, y) => {
        if (y < HIDDEN_ROWS) {
            return Array(COLS).fill(null);
        }

        const row = rows[y - HIDDEN_ROWS];

        if (row.length !== COLS || !/^[01]+$/.test(row)) {
            throw new Error(`Invalid board row: ${row}`);
        }

        return [...row].map(cell => cell === "1" ? "G" : null);
    });
}
