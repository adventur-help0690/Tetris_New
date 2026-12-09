// =================================================================================
// 7. RENDERING
// =================================================================================

function drawCell(context, x, y, type, size) {
    const sprite = getPieceSprite(type);
    if (sprite) {
        context.drawImage(
            sprite.image,
            sprite.sourceX,
            sprite.sourceY,
            sprite.sourceWidth,
            sprite.sourceHeight,
            x * size,
            y * size,
            size,
            size
        );
    } else {
        context.fillStyle = COLORS[type];
        context.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
        context.fillStyle = "#ffffff30";
        context.fillRect(x * size + 2, y * size + 2, size - 4, Math.max(2, size * 0.12));
    }
}

function renderBoard() {
    const hasTopWarning = board
        .slice(HIDDEN_ROWS, HIDDEN_ROWS + 3)
        .some(row => row.some(cell => cell !== null));
    boardCanvas.closest(".board-column").classList.toggle("has-top-warning", hasTopWarning);
    document.body.classList.toggle("has-top-warning", hasTopWarning);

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

    if (currentPiece) {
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

    for (const popup of lineSendPopups) {
        const progress = popup.age / LINE_SEND_MARGIN_MS;
        const countProgress = Math.min(1, popup.age / LINE_SEND_COUNT_UP_MS);
        const displayedCount = Math.max(
            1,
            Math.floor(popup.previousCount + (popup.count - popup.previousCount) * countProgress)
        );
        const fontSize = Math.min(
            LINE_SEND_MIN_FONT_SIZE + popup.count * LINE_SEND_FONT_PER_LINE,
            LINE_SEND_MAX_FONT_SIZE
        );
        boardContext.save();
        boardContext.globalAlpha = 1 - progress;
        boardContext.font = `bold ${fontSize}px Arial, Helvetica, sans-serif`;
        boardContext.textAlign = "center";
        boardContext.textBaseline = "middle";
        boardContext.lineWidth = 3;
        boardContext.strokeStyle = "#080a0f";
        boardContext.fillStyle = "#ffffff";
        boardContext.shadowColor = "#000000";
        boardContext.shadowBlur = 6;
        boardContext.strokeText(String(displayedCount), popup.x, popup.y - progress * 18);
        boardContext.fillText(String(displayedCount), popup.x, popup.y - progress * 18);
        boardContext.restore();
    }
}

function renderGarbageHoleIndicator() {
    const canvas = document.getElementById("garbageHoleIndicator");
    const context = canvas.getContext("2d");
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#080a0f";
    context.fillRect(0, 0, canvas.width, canvas.height);

    const shouldShow = currentGameMode.id === "CHSE" ||
        (currentGameMode.id === "ZEN" &&
            (gamePreferences.zen.garbageLinesEnabled ||
                gamePreferences.zen.garbageTimerEnabled ||
                gamePreferences.zen.backfireEnabled));
    canvas.hidden = !shouldShow;
    canvas.closest(".board-column").classList.toggle("has-garbage-hole-indicator", shouldShow);
    if (!shouldShow || (currentGameMode.id === "CHSE" && cheeseEnteredLines >= 40)) return;

    const hole = getNextGarbageHole();
    for (let x = 0; x < COLS; x++) {
        if (x !== hole) drawCell(context, x, 0, "G", CELL_SIZE);
        context.strokeStyle = "#ffffff22";
        context.strokeRect(x * CELL_SIZE, 0, CELL_SIZE, CELL_SIZE);
    }
}

function drawPreview(context, canvas, type, color = COLORS[type], spriteType = type) {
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
        const sprite = getPieceSprite(spriteType);
        if (sprite) {
            context.drawImage(
                sprite.image,
                sprite.sourceX,
                sprite.sourceY,
                sprite.sourceWidth,
                sprite.sourceHeight,
                offsetX + (x - minX) * size,
                offsetY + (y - minY) * size,
                size,
                size
            );
        } else {
            context.fillStyle = color;
            context.fillRect(offsetX + (x - minX) * size + 1, offsetY + (y - minY) * size + 1, size - 2, size - 2);
        }
    }
}

function renderHold() {
    drawPreview(holdContext, holdCanvas, heldPiece, canHold ? COLORS[heldPiece] : COLORS.G,
        canHold ? heldPiece : "G");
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

function render() {
    renderBoard();
    renderGarbageHoleIndicator();
}
