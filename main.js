const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const chokidar = require('chokidar');

let mainWindow;
const watchFolder = path.join(__dirname, 'Font Upload');

// Ensure the Font Upload folder exists on startup
if (!fs.existsSync(watchFolder)) {
    fs.mkdirSync(watchFolder);
}

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 900,
        height: 700,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false // Simplifies communication for local utility apps
        }
    });

    mainWindow.loadFile('index.html');
}

// Function to scan the folder and send font paths to the renderer
function scanFonts() {
    if (!mainWindow) return;

    fs.readdir(watchFolder, (err, files) => {
        if (err) return console.error("Unable to scan directory:", err);

        // Filter for .ttf files
        const ttfFiles = files
            .filter(file => path.extname(file).toLowerCase() === '.ttf')
            .map(file => ({
                name: path.basename(file, '.ttf'),
                path: path.join(watchFolder, file)
            }));

        mainWindow.webContents.send('fonts-updated', ttfFiles);
    });
}

app.whenReady().then(() => {
    createWindow();

    // Watch the folder for changes (additions, deletions)
    const watcher = chokidar.watch(watchFolder, { persistent: true });
    watcher.on('all', () => {
        scanFonts();
    });

    // Send initial font list once the window finishes loading
    mainWindow.webContents.on('did-finish-load', () => {
        scanFonts();
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});