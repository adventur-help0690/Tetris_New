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

    const sentLines = getLineSendAmount(cleared, spin, b2bEligible, allClear);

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
        level = currentGameMode.id === "Endls" || currentGameMode.id === "Bltz"
            ? Math.floor(lines / 10) + 1
            : 1;
        updateStats();
    } else if (isTSpin) {
        updateStats();
    }
    return { cleared, points: lineClearPoints, allClear, sentLines };
}

function getLineSendAmount(cleared, spin, b2bEligible, allClear) {
    const baseSend = spin === "T-spin"
        ? [0, 2, 4, 6][cleared] || 0
        : spin === "Mini T-spin"
            ? [0, 0, 1][cleared] || 0
            : [0, 0, 1, 2, 4][cleared] || 0;
    const comboBonus = cleared > 0 ? Math.min(5, Math.ceil(comboCount / 2)) : 0;
    const b2bBonus = b2bEligible
        ? Math.max(0, Math.floor(Math.sqrt(b2bCount)) - 1)
        : 0;
    const allClearBonus = allClear ? 10 : 0;
    return baseSend + comboBonus + b2bBonus + allClearBonus;
}

function recordLineSend(sentLines, cells) {
    lineSendMarginRemaining = LINE_SEND_MARGIN_MS;
    if (sentLines === 0) return;

    const previousCount = lineSendCount;
    lineSendCount += sentLines;
    const visibleCells = cells.filter(({ y }) => y >= HIDDEN_ROWS);
    const positionCells = visibleCells.length > 0 ? visibleCells : cells;
    const x = positionCells.reduce((sum, cell) => sum + cell.x + 0.5, 0) / positionCells.length;
    const y = positionCells.reduce((sum, cell) => sum + cell.y - HIDDEN_ROWS + 0.5, 0) / positionCells.length;
    lineSendPopups.push({
        previousCount,
        count: lineSendCount,
        x: x * CELL_SIZE,
        y: Math.max(0.5, Math.min(VISIBLE_ROWS - 0.5, y)) * CELL_SIZE,
        age: 0
    });
}

function updateLineSending(elapsed) {
    if (lineSendMarginRemaining > 0) {
        lineSendMarginRemaining = Math.max(0, lineSendMarginRemaining - elapsed);
        if (lineSendMarginRemaining === 0) lineSendCount = 0;
    }

    for (const popup of lineSendPopups) popup.age += elapsed;
    lineSendPopups = lineSendPopups.filter(popup => popup.age < LINE_SEND_MARGIN_MS);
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
    if (!element) return;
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

