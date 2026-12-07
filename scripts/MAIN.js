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
        const script = document.createElement("script"); // Create a new script element for each JS file
        script.src = new URL(file, scriptsBaseUrl); // Then set the src attribute to the file's URL
        script.async = false; // Ensure scripts are executed in order
        script.onload = resolve; // Resolve the promise when the script is loaded
        script.onerror = () => reject(new Error(`Unable to load ${script.src}`)); // Reject the promise if there's an error loading the script
        document.body.appendChild(script); // Lastly append the script element to the body of the document to start loading it
    });
}

async function loadScripts() {
    for (const file of scriptFiles) {
        await loadScript(file); // Await the loading of each script before moving on to the next one to ensure they are loaded in order
    }
}

loadScripts();