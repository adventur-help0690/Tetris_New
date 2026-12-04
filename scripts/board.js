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

    const result = clearLines(spin, isTSpin);
    if (result.cleared > 0) recordLineSend(result.sentLines, cells);
    showActionText(result.cleared, spin, result.points, result.allClear, currentPiece.type);
    const modeOutcome = handleGameMode({ type: "lineClear", cleared: result.cleared, spin });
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
