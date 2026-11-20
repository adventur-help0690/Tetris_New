// ================================
// 1. CONFIGURATION
// ================================

const COLS = 10;
const VISIBLE_ROWS = 20;
const HIDDEN_ROWS = 2;
const ROWS = VISIBLE_ROWS + HIDDEN_ROWS;
const CELL_SIZE = 30;
const FRAME_MS = 1000 / 60;
const ARR_FRAMES = 0.6;
const DAS_FRAMES = 8;
const SDF_MULTIPLIER = 40;
const LOCK_DELAY_MS = 500;
const MAX_LOCK_RESETS = 15;
const PREVIEW_COUNT = 3;

const COLORS = {
    I: "#35c9d0",
    J: "#4b68e8",
    L: "#f39a38",
    O: "#f2d13d",
    S: "#58c85b",
    T: "#ad62d5",
    Z: "#e65353"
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

// ================================
// 2. GAME STATE
// ================================

const boardCanvas = document.getElementById("board");
const boardContext = boardCanvas.getContext("2d");
const holdCanvas = document.getElementById("hold");
const holdContext = holdCanvas.getContext("2d");
const nextContainer = document.getElementById("next");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const startButton = document.getElementById("startButton");
const scoreElement = document.getElementById("score");
const linesElement = document.getElementById("lines");
const levelElement = document.getElementById("level");

let board;
let bag = [];
let queue = [];
let currentPiece = null;
let heldPiece = null;
let canHold = true;
let score = 0;
let lines = 0;
let level = 1;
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

// ================================
// 3. PIECES & COLLISION
// ================================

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
    return { type, x: 3, y: 0, rotation: 0 };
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

function resetLockAfterManipulation(wasGrounded) {
    if (wasGrounded && lockResets < MAX_LOCK_RESETS) {
        lockTimer = 0;
        lockResets++;
    }
}

// ================================
// 4. MOVEMENT & ROTATION
// ================================

function moveHorizontal(direction) {
    if (!currentPiece || collides(currentPiece, direction, 0)) return false;
    const wasGrounded = isGrounded();
    currentPiece.x += direction;
    resetLockAfterManipulation(wasGrounded);
    return true;
}

function rotatePiece(direction) {
    if (!currentPiece || currentPiece.type === "O") return;
    const from = currentPiece.rotation;
    const to = (from + direction + 4) % 4;
    const key = `${from}>${to}`;
    const kicks = currentPiece.type === "I" ? I_KICKS[key] : JLSTZ_KICKS[key];
    const wasGrounded = isGrounded();

    for (const [kickX, kickY] of kicks) {
        if (!collides(currentPiece, kickX, -kickY, to)) {
            currentPiece.x += kickX;
            currentPiece.y -= kickY;
            currentPiece.rotation = to;
            resetLockAfterManipulation(wasGrounded);
            return;
        }
    }
}

function moveDown(awardPoint = false) {
    if (!currentPiece || collides(currentPiece, 0, 1)) return false;
    currentPiece.y++;
    lockTimer = 0;
    if (awardPoint) {
        score++;
        updateStats();
    }
    return true;
}

function hardDrop() {
    let distance = 0;
    while (moveDown(false)) distance++;
    score += distance * 2;
    updateStats();
    lockPiece();
}

// ================================
// 5. LOCKING & LINE CLEARING
// ================================

function lockPiece() {
    if (!currentPiece) return;
    let toppedOut = false;

    for (const [cellX, cellY] of pieceCells(currentPiece)) {
        const x = currentPiece.x + cellX;
        const y = currentPiece.y + cellY;
        if (y < HIDDEN_ROWS) toppedOut = true;
        if (y >= 0 && y < ROWS) board[y][x] = currentPiece.type;
    }

    if (toppedOut) {
        endGame();
        return;
    }

    clearLines();
    canHold = true;
    spawnPiece();
}

function clearLines() {
    let cleared = 0;
    for (let y = ROWS - 1; y >= 0; y--) {
        if (board[y].every(cell => cell !== null)) {
            board.splice(y, 1);
            board.unshift(Array(COLS).fill(null));
            cleared++;
            y++;
        }
    }

    if (cleared > 0) {
        const points = [0, 100, 300, 500, 800];
        score += (points[cleared] || points[4]) * level;
        lines += cleared;
        level = Math.floor(lines / 10) + 1;
        updateStats();
    }
}

function spawnPiece() {
    fillQueue();
    currentPiece = makePiece(queue.shift());
    fillQueue();
    gravityAccumulator = 0;
    lockTimer = 0;
    lockResets = 0;
    if (collides(currentPiece)) endGame();
    renderNext();
}

function holdCurrentPiece() {
    if (!currentPiece || !canHold) return;
    const outgoing = currentPiece.type;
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

// ================================
// 6. RENDERING
// ================================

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

function drawPreview(context, canvas, type) {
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
        context.fillStyle = COLORS[type];
        context.fillRect(offsetX + (x - minX) * size + 1, offsetY + (y - minY) * size + 1, size - 2, size - 2);
    }
}

function renderHold() {
    drawPreview(holdContext, holdCanvas, heldPiece);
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
    linesElement.textContent = String(lines);
    levelElement.textContent = String(level);
}

function render() {
    renderBoard();
}

// ================================
// 7. INPUT & HANDLING
// ================================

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
    const direction = key === "arrowleft" || key === "a" ? -1 :
        key === "arrowright" || key === "d" ? 1 : 0;
    if (direction || ["arrowdown", "arrowup", " ", "x", "z", "c", "shift"].includes(key)) {
        event.preventDefault();
    }
    if (!running || event.repeat) return;

    if (direction) {
        heldDirections = heldDirections.filter(value => value !== direction);
        heldDirections.push(direction);
        setActiveDirection();
    } else if (key === "arrowdown" || key === "s") {
        softDrop = true;
    } else if (key === "arrowup" || key === "x") {
        rotatePiece(1);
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
    if (key === "arrowdown" || key === "s") softDrop = false;
    if (key === "arrowleft" || key === "a") {
        heldDirections = heldDirections.filter(value => value !== -1);
        setActiveDirection();
    }
    if (key === "arrowright" || key === "d") {
        heldDirections = heldDirections.filter(value => value !== 1);
        setActiveDirection();
    }
}

// ================================
// 8. GAME LOOP
// ================================

function updateFrame() {
    if (!running || !currentPiece) return;
    updateHorizontalHandling();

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
    const elapsed = Math.min(timestamp - previousTime, 250);
    previousTime = timestamp;
    frameAccumulator += elapsed;

    while (frameAccumulator >= FRAME_MS && running) {
        updateFrame();
        frameAccumulator -= FRAME_MS;
    }
    render();
    if (running) requestAnimationFrame(gameLoop);
}

// ================================
// 9. GAME CONTROLS
// ================================

function startGame() {
    board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    bag = [];
    queue = [];
    heldPiece = null;
    canHold = true;
    score = 0;
    lines = 0;
    level = 1;
    gravityAccumulator = 0;
    lockTimer = 0;
    lockResets = 0;
    frameAccumulator = 0;
    previousTime = 0;
    softDrop = false;
    heldDirections = [];
    activeDirection = 0;
    fillQueue();
    spawnPiece();
    updateStats();
    renderHold();
    overlay.classList.add("hidden");
    running = true;
    requestAnimationFrame(gameLoop);
}

function endGame() {
    running = false;
    currentPiece = null;
    overlayTitle.textContent = "Game Over";
    startButton.textContent = "Restart";
    overlay.classList.remove("hidden");
    render();
}

startButton.addEventListener("click", startGame);
window.addEventListener("keydown", handleKeyDown);
window.addEventListener("keyup", handleKeyUp);
window.addEventListener("blur", () => {
    softDrop = false;
    heldDirections = [];
    activeDirection = 0;
});

board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
renderBoard();
renderHold();
