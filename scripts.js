// NOTES:
// This file has been splitted into multiple files in scripts/ for better organization at v0.3.2. And might no longer be used in future versions of the game.
// However, this file will still stay here for the sake of backward compatibility with older versions of the game.


// =================================================================================
// 1. CONFIGURATION
// =================================================================================

const COLS = 10;
const VISIBLE_ROWS = 20;
const HIDDEN_ROWS = 20;
const ROWS = VISIBLE_ROWS + HIDDEN_ROWS;
const CELL_SIZE = 30;
const FRAME_MS = 1000 / 60;
const LOCK_DELAY_MS = 500;
const MAX_LOCK_RESETS = 15;
const PREVIEW_COUNT = 5;
// Handlings
const ARR_FRAMES = 0.6;
const DAS_FRAMES = 8;
const SDF_MULTIPLIER = 40;

const BLITZ_DURATION_MS = 120000;
const DECAY_DURATION_MS = 3000; // For fading effects of action text and perfect clear text.
const COUNTDOWN_SECONDS = 3;

const gameModes = {
    "40L": {
        id: "40L",
        name: "40 Lines",
        description: "Clear 40 lines as fast as possible."
    },
    "Blitz": {
        id: "Blitz",
        name: "Blitz",
        description: "Score as many points as possible in 2 minutes."
    },
    "20G": {
        id: "20G",
        name: "20G",
        description: "Clear 20 lines with increased gravity."
    },
    "20TSD": {
        id: "20TSD",
        name: "20 TSD",
        description: "Clear 20 lines with T-Spin Doubles only."
    },
    "Endless": {
        id: "Endless",
        name: "Endless",
        description: "Play indefinitely and try to achieve the highest score."
    }
};
let currentGameMode = gameModes["Endless"];

const COLORS = {
    I: "#35c9d0",
    J: "#4b68e8",
    L: "#f39a38",
    O: "#f2d13d",
    S: "#58c85b",
    T: "#ad62d5",
    Z: "#e65353",
    G: "#808080" // Garbage minos
};

const PIECES = {
    I: [[0, 1], [1, 1], [2, 1], [3, 1]],
    J: [[0, 0], [0, 1], [1, 1], [2, 1]],
    L: [[2, 0], [0, 1], [1, 1], [2, 1]],
    O: [[1, 0], [2, 0], [1, 1], [2, 1]],
    S: [[1, 0], [2, 0], [0, 1], [1, 1]],
    T: [[1, 0], [0, 1], [1, 1], [2, 1]],
    Z: [[0, 0], [1, 0], [1, 1], [2, 1]]
};

const GRAVITY_FRAMES = [60, 48, 38, 30, 24, 19, 15, 12, 9, 7, 5, 4, 3, 2, 1];

// SRS kick offsets use positive Y upward; convert to canvas coordinates on use.
const JLSTZ_KICKS = {
    "0>1": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    "1>0": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
    "1>2": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
    "2>1": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    "2>3": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
    "3>2": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    "3>0": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    "0>3": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]]
};

const I_KICKS = {
    "0>1": [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
    "1>0": [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
    "1>2": [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
    "2>1": [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
    "2>3": [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
    "3>2": [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
    "3>0": [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
    "0>3": [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]]
};

const ROTATION_180_KICKS = {
    "0>2": [[0, 0], [0, 1], [1, 1], [-1, 1], [1, 0], [-1, 0]],
    "2>0": [[0, 0], [0, -1], [-1, -1], [1, -1], [-1, 0], [1, 0]],
    "1>3": [[0, 0], [1, 0], [1, 2], [1, 1], [0, 2], [0, 1]],
    "3>1": [[0, 0], [-1, 0], [-1, 2], [-1, 1], [0, 2], [0, 1]]
};

const testing = false; // Set to true to test SRS rotations with a custom board and bag. Set to false for normal gameplay.
let testBoard = [
    "0000000000",
    "0000000000",
    "0000000000",
    "0000000000",
    "0000000000",
    "0000000000",
    "0000000000",
    "0000000000",
    "0000000000",
    "0000000000",
    "0000000000",
    "0000000000",
    "0000000000",
    "0000000000",
    "0000000000",
    "0000000000",
    "0000000000",
    "0000000000",
    "1001111111",
    "1001111111"
];
// testBoard = Array(20).fill("0000000000"); // Empty board
const testBag = ["O"] // Append at the start of the bag. After that follow the same 7-bag rule.
const DEBUGGING = true; // Set to true to show debugging information in the action text. Set to false to hide it.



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

// =================================================================================
// 3. PIECES & COLLISION
// =================================================================================

function refillBag() {
    const pieces = Object.keys(PIECES);
    for (let i = pieces.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pieces[i], pieces[j]] = [pieces[j], pieces[i]];
    }
    bag.push(...pieces);
}

function takeFromBag() {
    if (bag.length === 0) refillBag();
    return bag.shift();
}

function fillQueue() {
    while (queue.length < PREVIEW_COUNT + 1) queue.push(takeFromBag());
}

function makePiece(type) {
    return {
        type,
        x: 3,
        y: HIDDEN_ROWS - 2,
        rotation: 0
    };
}

function pieceCells(piece, rotation = piece.rotation) {
    let cells = PIECES[piece.type].map(([x, y]) => [x, y]);
    for (let turn = 0; turn < rotation; turn++) {
        const pivot = piece.type === "I" ? 3 : 2;
        cells = cells.map(([x, y]) => [pivot - y, x]);
    }
    return cells;
}

function collides(piece, offsetX = 0, offsetY = 0, rotation = piece.rotation) {
    return pieceCells(piece, rotation).some(([cellX, cellY]) => {
        const x = piece.x + cellX + offsetX;
        const y = piece.y + cellY + offsetY;
        return x < 0 || x >= COLS || y >= ROWS ||
            (y >= 0 && board[y][x] !== null);
    });
}

function isGrounded(piece = currentPiece) {
    return collides(piece, 0, 1);
}

function getCornerState(piece) {
    const centerX = piece.x + 1;
    const centerY = piece.y + 1;
    const corners = [
        [-1, -1], // top-left
        [1, -1],  // top-right
        [-1, 1],  // bottom-left
        [1, 1]    // bottom-right
    ];

    return corners.map(([offsetX, offsetY]) => {
        const x = centerX + offsetX;
        const y = centerY + offsetY;
        return x < 0 || x >= COLS || y < 0 || y >= ROWS ||
            board[y][x] !== null;
    });
}

function isTSpin(piece) {
    return getTSpinType(piece) !== null;
}

function getTSpinType(piece) {
    if (!piece || piece.type !== "T" || !lastActionWasRotation) return null;

    const [topLeft, topRight, bottomLeft, bottomRight] = getCornerState(piece);
    const occupiedCorners =
        Number(topLeft) + Number(topRight) +
        Number(bottomLeft) + Number(bottomRight);

    if (occupiedCorners < 2) return null;

    let frontCornersFilled;
    if (piece.rotation === 0) {
        frontCornersFilled = topLeft && topRight;
    } else if (piece.rotation === 1) {
        frontCornersFilled = topRight && bottomRight;
    } else if (piece.rotation === 2) {
        frontCornersFilled = bottomLeft && bottomRight;
    } else {
        frontCornersFilled = topLeft && bottomLeft;
    }

    if (occupiedCorners >= 3 && (frontCornersFilled || lastRotationKickIndex === 4)) return "T-spin";
    return "Mini T-spin";
}

function getSpinType(piece) {
    if (!piece || piece.type === "O" || !lastActionWasRotation) return null;
    if (piece.type === "T") return getTSpinType(piece);

    const directions = [[0, -1], [1, 0], [-1, 0], [0, 1]];
    const canMove = directions.some(([offsetX, offsetY]) =>
        !collides(piece, offsetX, offsetY)
    );
    return canMove ? null : `${piece.type}-spin`;
}

function resetLockAfterManipulation(wasGrounded) {
    if (wasGrounded && lockResets < MAX_LOCK_RESETS) {
        lockTimer = 0;
        lockResets++;
    }
}

// =================================================================================
// 4. MOVEMENT & ROTATION
// =================================================================================

function moveHorizontal(direction) {
    if (!currentPiece || collides(currentPiece, direction, 0)) return false;
    const wasGrounded = isGrounded();
    currentPiece.x += direction;
    lastActionWasRotation = false;
    lastRotationKickIndex = -1;
    resetLockAfterManipulation(wasGrounded);
    return true;
}

function rotatePiece(direction) {
    if (!currentPiece || currentPiece.type === "O") return;
    const from = currentPiece.rotation;
    const to = (from + direction + 4) % 4;
    const key = `${from}>${to}`;
    const kicks = direction === 2
        ? ROTATION_180_KICKS[key]
        : currentPiece.type === "I" ? I_KICKS[key] : JLSTZ_KICKS[key];
    const wasGrounded = isGrounded();

    for (const [kickIndex, [kickX, kickY]] of kicks.entries()) {
        if (!collides(currentPiece, kickX, -kickY, to)) {
            currentPiece.x += kickX;
            currentPiece.y -= kickY;
            currentPiece.rotation = to;
            lastActionWasRotation = true;
            lastRotationKickIndex = kickIndex;
            resetLockAfterManipulation(wasGrounded);
            return;
        }
    }
}

function moveDown(awardPoint = false, invalidateSpin = true) {
    if (!currentPiece || collides(currentPiece, 0, 1)) return false;

    currentPiece.y++;

    if (invalidateSpin) {
        lastActionWasRotation = false;
        lastRotationKickIndex = -1;
    }

    if (awardPoint) {
        score++;
        updateStats();
    }

    return true;
}

function hardDrop() {
    let distance = 0;

    while (moveDown(false, false)) {
        distance++;
    }

    // A piece that travelled downward after rotating
    // wasn't rotated directly into its final position.
    if (distance > 0) {
        lastActionWasRotation = false;
        lastRotationKickIndex = -1;
    }

    score += distance * 2;
    updateStats();
    lockPiece();
}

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

function clearLines(spin = null, isTSpin = false) {
    let cleared = 0;
    for (let y = ROWS - 1; y >= 0; y--) {
        if (board[y].every(cell => cell !== null)) {
            board.splice(y, 1);
            board.unshift(Array(COLS).fill(null));
            cleared++;
            y++;
        }
    }

    let lineClearPoints = 0;
    const allClear = cleared > 0 && board.every(row => row.every(cell => cell === null));
    let baseClearPoints = 0;
    const b2bEligible = cleared > 0 && (cleared === 4 || spin !== null || allClear);

    if (isTSpin) {
        const spinPoints = spin === "Mini T-spin"
            ? [100, 200, 400, 0]
            : [400, 800, 1200, 1600];
        baseClearPoints = spinPoints[cleared];
    } else if (cleared > 0) {
        const points = [0, 100, 300, 500, 800];
        baseClearPoints = points[cleared] || points[4];
    }

    if (cleared > 0) {
        comboCount = hasPreviousLineClear ? comboCount + 1 : 0;
        hasPreviousLineClear = true;

        if (b2bEligible) {
            b2bCount++;
        } else {
            b2bCount = 0;
        }
    } else {
        comboCount = 0;
        hasPreviousLineClear = false;
    }

    lineClearPoints = baseClearPoints * level;
    if (b2bEligible) lineClearPoints += baseClearPoints * 0.5 * level;
    if (cleared > 0) lineClearPoints += baseClearPoints * comboCount * level;
    score += lineClearPoints;

    if (cleared > 0) {
        if (allClear) {
            const allClearPoints = [0, 800, 1200, 1800, 2000][cleared] * level;
            lineClearPoints += allClearPoints;
            score += allClearPoints;
        }
    }

    if (cleared > 0) {
        lines += cleared;
        level = currentGameMode.id === "Endless" || currentGameMode.id === "Blitz"
            ? Math.floor(lines / 10) + 1
            : 1;
        updateStats();
    } else if (isTSpin) {
        updateStats();
    }
    return { cleared, points: lineClearPoints, allClear };
}

function showActionText(cleared, spin, points = 0, allClear = false, pieceType = null) {
    const lineNames = ["", "Single", "Double", "Triple", "Tetris"];
    setActionText(lineActionElement, cleared > 0 ? lineNames[cleared] || "Tetris" : "");
    setActionText(spinActionElement, spin || "");
    spinActionElement.style.color = spin && pieceType ? COLORS[pieceType] : "";
    setActionText(comboActionElement, comboCount > 0 ? `#${comboCount} Combo` : "");
    b2bActionElement.classList.remove("action-fade");
    b2bActionElement.style.opacity = "";
    b2bActionElement.style.visibility = "";
    b2bActionElement.textContent = b2bCount > 1 ? `B2B x${b2bCount}` : "";
    setPerfectClear(allClear);
    setActionText(scoreActionElement, DEBUGGING && points > 0 ? `+${points}` : "");
}

function setActionText(element, text) {
    element.classList.remove("action-fade");
    element.textContent = text;
    if (text) {
        void element.offsetWidth;
        element.classList.add("action-fade");
    }
}

function setPerfectClear(isVisible) {
    perfectClearElement.classList.remove("animate");
    perfectClearElement.textContent = isVisible ? "ALL CLEAR" : "";
    if (isVisible) {
        void perfectClearElement.offsetWidth;
        perfectClearElement.classList.add("animate");
    }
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

// =================================================================================
// 7. RENDERING
// =================================================================================

function drawCell(context, x, y, type, size) {
    context.fillStyle = COLORS[type];
    context.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
    context.fillStyle = "#ffffff30";
    context.fillRect(x * size + 2, y * size + 2, size - 4, Math.max(2, size * 0.12));
}

function renderBoard() {
    boardContext.clearRect(0, 0, boardCanvas.width, boardCanvas.height);
    boardContext.fillStyle = "#080a0f";
    boardContext.fillRect(0, 0, boardCanvas.width, boardCanvas.height);

    for (let y = HIDDEN_ROWS; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
            const type = board[y][x];
            if (type) drawCell(boardContext, x, y - HIDDEN_ROWS, type, CELL_SIZE);
            boardContext.strokeStyle = "#ffffff0d";
            boardContext.strokeRect(x * CELL_SIZE, (y - HIDDEN_ROWS) * CELL_SIZE, CELL_SIZE, CELL_SIZE);
        }
    }

    if (!currentPiece) return;
    let ghostY = currentPiece.y;
    while (!collides(currentPiece, 0, ghostY - currentPiece.y + 1)) ghostY++;

    boardContext.globalAlpha = 0.22;
    for (const [x, y] of pieceCells(currentPiece)) {
        const visibleY = ghostY + y - HIDDEN_ROWS;
        if (visibleY >= 0) drawCell(boardContext, currentPiece.x + x, visibleY, currentPiece.type, CELL_SIZE);
    }
    boardContext.globalAlpha = 1;

    for (const [x, y] of pieceCells(currentPiece)) {
        const visibleY = currentPiece.y + y - HIDDEN_ROWS;
        if (visibleY >= 0) drawCell(boardContext, currentPiece.x + x, visibleY, currentPiece.type, CELL_SIZE);
    }
}

function drawPreview(context, canvas, type, color = COLORS[type]) {
    context.clearRect(0, 0, canvas.width, canvas.height);
    if (!type) return;
    const cells = PIECES[type];
    const minX = Math.min(...cells.map(([x]) => x));
    const maxX = Math.max(...cells.map(([x]) => x));
    const minY = Math.min(...cells.map(([, y]) => y));
    const maxY = Math.max(...cells.map(([, y]) => y));
    const size = 20;
    const offsetX = (canvas.width - (maxX - minX + 1) * size) / 2;
    const offsetY = (canvas.height - (maxY - minY + 1) * size) / 2;
    for (const [x, y] of cells) {
        context.fillStyle = color;
        context.fillRect(offsetX + (x - minX) * size + 1, offsetY + (y - minY) * size + 1, size - 2, size - 2);
    }
}

function renderHold() {
    drawPreview(holdContext, holdCanvas, heldPiece, canHold ? COLORS[heldPiece] : COLORS.G);
}

function renderNext() {
    nextContainer.replaceChildren();
    queue.slice(0, PREVIEW_COUNT).forEach(type => {
        const canvas = document.createElement("canvas");
        canvas.className = "preview";
        canvas.width = 96;
        canvas.height = 72;
        drawPreview(canvas.getContext("2d"), canvas, type);
        nextContainer.appendChild(canvas);
    });
}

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

function render() {
    renderBoard();
}

// =================================================================================
// 8. INPUT & HANDLING
// =================================================================================

function setActiveDirection() {
    const nextDirection = heldDirections.length ? heldDirections[heldDirections.length - 1] : 0;
    if (nextDirection !== activeDirection) {
        activeDirection = nextDirection;
        dasElapsed = 0;
        arrElapsed = 0;
        if (activeDirection) moveHorizontal(activeDirection);
    }
}

function updateHorizontalHandling() {
    if (!activeDirection) return;
    dasElapsed++;
    if (dasElapsed < DAS_FRAMES) return;
    arrElapsed++;
    while (arrElapsed + 1e-8 >= ARR_FRAMES) {
        moveHorizontal(activeDirection);
        arrElapsed -= ARR_FRAMES;
    }
}

function handleKeyDown(event) {
    const key = event.key.toLowerCase();
    const direction = key === "arrowleft" ? -1 :
        key === "arrowright" ? 1 : 0;
    if (direction || ["arrowdown", "arrowup", " ", "a", "x", "z", "c", "shift"].includes(key)) {
        event.preventDefault();
    }
    if (!running || event.repeat) return;

    if (direction) {
        heldDirections = heldDirections.filter(value => value !== direction);
        heldDirections.push(direction);
        setActiveDirection();
    } else if (key === "arrowdown") {
        softDrop = true;
    } else if (key === "arrowup" || key === "x") {
        rotatePiece(1);
    } else if (key === "a") {
        rotatePiece(2);
    } else if (key === "z") {
        rotatePiece(-1);
    } else if (key === " ") {
        hardDrop();
    } else if (key === "c" || key === "shift") {
        holdCurrentPiece();
    }
}

function handleKeyUp(event) {
    const key = event.key.toLowerCase();
    if (key === "arrowdown") softDrop = false;
    if (key === "arrowleft") {
        heldDirections = heldDirections.filter(value => value !== -1);
        setActiveDirection();
    }
    if (key === "arrowright") {
        heldDirections = heldDirections.filter(value => value !== 1);
        setActiveDirection();
    }
}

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
        const gravityFrames = GRAVITY_FRAMES[Math.min(level - 1, GRAVITY_FRAMES.length - 1)];
        gravityAccumulator += (softDrop ? SDF_MULTIPLIER : 1) / gravityFrames;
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
    if (!running) return;
    if (!previousTime) previousTime = timestamp;
    const elapsed = Math.max(timestamp - previousTime, 0);
    previousTime = timestamp;
    frameAccumulator += Math.min(elapsed, 250);

    const modeOutcome = handleGameMode({ type: "timerTick", elapsed });
    if (modeOutcome) {
        endGame(modeOutcome);
        render();
        return;
    }

    while (frameAccumulator >= FRAME_MS && running) {
        updateFrame();
        frameAccumulator -= FRAME_MS;
    }
    render();
    if (running) requestAnimationFrame(gameLoop);
}

// =================================================================================
// 10. GAME CONTROLS
// =================================================================================

function startGame() {
    if (running || startCountdownTimer !== null) return;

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
    remainingLines = 40;
    remainingTSD = 20;
    remainingTimeMs = BLITZ_DURATION_MS;
    elapsedTimeMs = 0;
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
    overlayTitle.textContent = title;
    startButton.textContent = "Restart";
    startButton.hidden = false;
    startButton.disabled = false;
    gameModeSelect.disabled = false;
    overlay.classList.remove("hidden");
    render();
}

gameModeSelect.addEventListener("change", handleGameModeSelection);
startButton.addEventListener("click", startGame);
window.addEventListener("keydown", handleKeyDown);
window.addEventListener("keyup", handleKeyUp);
window.addEventListener("blur", () => {
    softDrop = false;
    heldDirections = [];
    activeDirection = 0;
});

board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
handleGameModeSelection();
renderBoard();
renderHold();
