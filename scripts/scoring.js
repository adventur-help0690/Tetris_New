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

