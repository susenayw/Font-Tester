const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const chokidar = require('chokidar');

let mainWindow;
const watchFolder = path.join(__dirname, 'Font Upload');

// Supported font extensions
const SUPPORTED_EXTENSIONS = ['.ttf', '.otf', '.woff', '.woff2', '.eot'];

if (!fs.existsSync(watchFolder)) {
    fs.mkdirSync(watchFolder);
}

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 900,
        height: 700,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false
        }
    });

    mainWindow.loadFile('index.html');
}

// Recursive scanner that picks up all supported font extensions
function getFilesRecursively(dir, allFiles = []) {
    const files = fs.readdirSync(dir);

    files.forEach(file => {
        const fullPath = path.join(dir, file);
        if (fs.statSync(fullPath).isDirectory()) {
            getFilesRecursively(fullPath, allFiles);
        } else {
            const ext = path.extname(file).toLowerCase();
            if (SUPPORTED_EXTENSIONS.includes(ext)) {
                const relativePath = path.relative(watchFolder, fullPath);
                // Remove the extension from the display name
                const displayName = relativePath.slice(0, -ext.length);

                allFiles.push({
                    name: displayName, 
                    path: fullPath,
                    ext: ext // Pass the extension to help CSS format hints if needed
                });
            }
        }
    });

    return allFiles;
}

function scanFonts() {
    if (!mainWindow) return;

    try {
        const fontFiles = getFilesRecursively(watchFolder);
        mainWindow.webContents.send('fonts-updated', fontFiles);
    } catch (err) {
        console.error("Unable to scan directory:", err);
    }
}

app.whenReady().then(() => {
    createWindow();

    const watcher = chokidar.watch(watchFolder, { persistent: true });
    watcher.on('all', () => {
        scanFonts();
    });

    mainWindow.webContents.on('did-finish-load', () => {
        scanFonts();
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});