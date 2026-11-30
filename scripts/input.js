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

