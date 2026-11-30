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

