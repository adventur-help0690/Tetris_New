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

    if (occupiedCorners <= 2) return null;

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

