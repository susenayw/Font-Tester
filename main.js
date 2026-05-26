const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const chokidar = require('chokidar');

let mainWindow;

// PORTABLE RESOLUTION: Resolves directly next to the running executable when built
const watchFolder = app.isPackaged 
    ? path.join(process.resourcesPath, 'Font Upload')
    : path.join(__dirname, 'Font Upload');

// Bulletproof check: Ensure a clean writable folder exists on startup
if (fs.existsSync(watchFolder)) {
    const stat = fs.statSync(watchFolder);
    if (!stat.isDirectory()) {
        fs.unlinkSync(watchFolder);
        fs.mkdirSync(watchFolder, { recursive: true });
    }
} else {
    fs.mkdirSync(watchFolder, { recursive: true });
}

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1050,
        height: 750,
        minWidth: 600,   
        minHeight: 450,  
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
            if (['.ttf', '.otf', '.woff', '.woff2', '.eot'].includes(ext)) {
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

function copyFolderRecursive(srcFolder, destFolder) {
    if (!fs.existsSync(destFolder)) {
        fs.mkdirSync(destFolder, { recursive: true });
    }

    const items = fs.readdirSync(srcFolder);
    items.forEach(item => {
        const srcPath = path.join(srcFolder, item);
        const destPath = path.join(destFolder, item);

        if (fs.statSync(srcPath).isDirectory()) {
            copyFolderRecursive(srcPath, destPath);
        } else {
            const ext = path.extname(item).toLowerCase();
            if (['.ttf', '.otf', '.woff', '.woff2', '.eot'].includes(ext)) {
                try {
                    fs.copyFileSync(srcPath, destPath);
                } catch (err) {
                    console.error(`Failed to copy font file: ${item}`, err);
                }
            }
        }
    });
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

ipcMain.on('open-font-picker', async (event) => {
    const result = await dialog.showOpenDialog(mainWindow, {
        title: 'Select Font Files or Folders',
        properties: ['openFile', 'openDirectory', 'multiSelections'],
        filters: [
            { name: 'Font Files', extensions: ['ttf', 'otf', 'woff', 'woff2', 'eot'] }
        ]
    });

    if (!result.canceled && result.filePaths.length > 0) {
        result.filePaths.forEach(targetPath => {
            const baseName = path.basename(targetPath);
            const isDirectory = fs.statSync(targetPath).isDirectory();

            if (isDirectory) {
                const destinationDir = path.join(watchFolder, baseName);
                copyFolderRecursive(targetPath, destinationDir);
            } else {
                const destinationPath = path.join(watchFolder, baseName);
                try {
                    fs.copyFileSync(targetPath, destinationPath);
                } catch (err) {
                    console.error(`Failed to copy font file: ${baseName}`, err);
                }
            }
        });
    }
});

ipcMain.on('window-minimize', () => { mainWindow.minimize(); });
ipcMain.on('window-maximize', () => {
    if (mainWindow.isMaximized()) mainWindow.unmaximize();
    else mainWindow.maximize();
});
ipcMain.on('window-close', () => { mainWindow.close(); });

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});