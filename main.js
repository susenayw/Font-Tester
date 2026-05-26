const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const chokidar = require('chokidar');

let mainWindow;
const watchFolder = path.join(__dirname, 'Font Upload');

const SUPPORTED_EXTENSIONS = ['.ttf', '.otf', '.woff', '.woff2', '.eot'];

if (!fs.existsSync(watchFolder)) {
    fs.mkdirSync(watchFolder);
}

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1050,
        height: 750,
        frame: false, 
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false
        }
    });

    mainWindow.loadFile('index.html');
}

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
                const displayName = relativePath.slice(0, -ext.length);

                allFiles.push({
                    name: displayName, 
                    path: fullPath,
                    ext: ext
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
        console.error("Unable to scan font workspace directory:", err);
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

ipcMain.on('window-minimize', () => {
    mainWindow.minimize();
});

ipcMain.on('window-maximize', () => {
    if (mainWindow.isMaximized()) {
        mainWindow.unmaximize();
    } else {
        mainWindow.maximize();
    }
});

ipcMain.on('window-close', () => {
    mainWindow.close();
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});