// =================================================================================
// 8. INPUT & HANDLING
// =================================================================================

let heldSoftDropKeys = [];

function setActiveDirection() {
    const nextDirection = heldDirections.length
        ? heldDirections[heldDirections.length - 1].direction
        : 0;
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
    if (dasElapsed < gamePreferences.handling.das) return;
    arrElapsed++;
    while (arrElapsed + 1e-8 >= gamePreferences.handling.arr) {
        moveHorizontal(activeDirection);
        arrElapsed -= gamePreferences.handling.arr;
    }
}

function handleKeyDown(event) {
    if (capturePreferenceKey(event)) return;
    if (document.getElementById("settingsDialog").open) return;

    const code = event.code;
    const isStartKey = code === "Space" || event.key === " ";
    if (!running &&
        startCountdownTimer === null &&
        !startButton.hidden &&
        !startButton.disabled &&
        isStartKey &&
        !event.repeat) {
        event.preventDefault();
        startButton.click();
        return;
    }
    const direction = isPreferenceKeyBound("left", code) ? -1 :
        isPreferenceKeyBound("right", code) ? 1 : 0;
    const isSoftDrop = isPreferenceKeyBound("softDrop", code);
    const isRotateCW = isPreferenceKeyBound("rotateCW", code);
    const isRotate180 = isPreferenceKeyBound("rotate180", code);
    const isRotateCCW = isPreferenceKeyBound("rotateCCW", code);
    const isHardDrop = isPreferenceKeyBound("hardDrop", code);
    const isHold = isPreferenceKeyBound("hold", code);
    if (direction || isSoftDrop || isRotateCW || isRotate180 || isRotateCCW || isHardDrop || isHold) {
        event.preventDefault();
    }
    if (!running || event.repeat) return;

    if (direction) {
        heldDirections = heldDirections.filter(value => value.code !== code);
        heldDirections.push({ code, direction });
        setActiveDirection();
    }
    if (isSoftDrop && !heldSoftDropKeys.includes(code)) {
        heldSoftDropKeys.push(code);
        softDrop = true;
    }
    if (isRotateCW) rotatePiece(1);
    if (isRotate180) rotatePiece(2);
    if (isRotateCCW) rotatePiece(-1);
    if (isHardDrop) hardDrop();
    if (isHold) holdCurrentPiece();
}

function handleKeyUp(event) {
    const code = event.code;
    const hasHeldDirection = heldDirections.some(value => value.code === code);
    if (hasHeldDirection) {
        heldDirections = heldDirections.filter(value => value.code !== code);
        setActiveDirection();
    }
    heldSoftDropKeys = heldSoftDropKeys.filter(value => value !== code);
    softDrop = heldSoftDropKeys.length > 0;
}

