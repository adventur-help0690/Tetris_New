const scriptsBaseUrl = new URL(".", document.currentScript.src);
const scriptFiles = [
    "config.js",
    "settings.js",
    "preferences.js",
    "pieces.js",
    "movement.js",
    "board.js",
    "scoring.js",
    "renderer.js",
    "input.js",
    "game.js"
];

function loadScript(file) {
    return new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = new URL(file, scriptsBaseUrl);
        script.async = false;
        script.onload = resolve;
        script.onerror = () => reject(new Error(`Unable to load ${script.src}`));
        document.body.appendChild(script);
    });
}

async function loadScripts() {
    for (const file of scriptFiles) {
        await loadScript(file);
    }
}

loadScripts();