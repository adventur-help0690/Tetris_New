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
const SDF_MULTIPLIER = 50;

const BLITZ_DURATION_MS = 120000;
const DECAY_DURATION_MS = 3000; // For fading effects of action text and perfect clear text.
const LINE_SEND_MARGIN_MS = 3000;
const LINE_SEND_COUNT_UP_MS = 500;
const LINE_SEND_MIN_FONT_SIZE = 20;
const LINE_SEND_FONT_PER_LINE = 5;
const LINE_SEND_MAX_FONT_SIZE = 48;
const COUNTDOWN_SECONDS = 3;
const GARBAGE_MESSINESS = 50;

const gameModes = {
    "40L": {
        id: "40L",
        name: "40 Lines",
        description: "Clear 40 lines as fast as possible."
    },
    "Blitz": {
        id: "Bltz",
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
    "CHSE": {
        id: "CHSE",
        name: "Cheese Race",
        description: "Clear 40 lines of garbage with maximum messiness."
    },
    "ZEN": {
        id: "ZEN",
        name: "Zen",
        description: "Play with customized gravity and garbage settings."
    },
    "Endless": {
        id: "Endls",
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
    "1110000111",
    "1110000111",
    "1110000111",
    "1110000111",
    "1110000111",
    "1110000111",
    "1110000111",
    "1110000111",
    "1110000111",
    "1110000111",
    "1110000111",
    "1110000111",
    "1110000111",
    "1110000111",
    "1110000111",
    "1110000111",
    "1110000111",
    "1110000111",
    "1110000111",
    "1110000111"
];
// testBoard = Array(20).fill("0000000000"); // Empty board
const testBag = ["I", "I", "I", "I", "I", "I", "I", "I", "I", "I", "I", "I", "I", "I", "I"] // Append at the start of the bag. After that follow the same 7-bag rule.
const DEBUGGING = true; // Set to true to show debugging information in the action text. Set to false to hide it.


