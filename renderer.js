const { ipcRenderer } = require('electron');

const fontSelect = document.getElementById('font-select');
const testerInput = document.getElementById('tester-input');
const dynamicFontsStyle = document.getElementById('dynamic-fonts');
const formatBlock = document.getElementById('format-block');
const fontSizeSelect = document.getElementById('font-size');
const listSelect = document.getElementById('list-select');

// Formatting Toolbar Reference States
const btnBold = document.getElementById('btn-bold');
const btnItalic = document.getElementById('btn-italic');
const btnUnderline = document.getElementById('btn-underline');
const btnStrike = document.getElementById('btn-strike');

// Windows Menu Layout Selectors
const menuDotsToggle = document.getElementById('menu-dots-toggle');
const appMenuBar = document.getElementById('app-menu-bar');
const menuContainers = document.querySelectorAll('.menu-container');

let isMenuBarActive = false;

function getFontFormatHint(ext) {
    switch (ext) {
        case '.ttf': return "format('truetype')";
        case '.otf': return "format('opentype')";
        case '.woff': return "format('woff')";
        case '.woff2': return "format('woff2')";
        case '.eot': return "format('embedded-opentype')";
        default: return "";
    }
}

// 1. NESTED DIRECTORY FONT HANDLING
ipcRenderer.on('fonts-updated', (event, fontList) => {
    const currentSelection = fontSelect.value;

    fontSelect.innerHTML = '';
    dynamicFontsStyle.innerHTML = '';

    if (fontList.length === 0) {
        fontSelect.innerHTML = '<option value="">-- No fonts detected in folder --</option>';
        updatePreviewStyle();
        return;
    }

    let styleRules = '';
    const groups = {};

    fontList.forEach(font => {
        const safePath = font.path.replace(/\\/g, '/');
        const cssFontId = font.name.replace(/[\/\s\.]/g, '-'); 
        const formatHint = getFontFormatHint(font.ext);
        
        styleRules += `
            @font-face {
                font-family: '${cssFontId}';
                src: url('file://${safePath}') ${formatHint};
            }
        `;

        const pathParts = font.name.split('/');
        let groupName = 'Root / Unorganized';
        let fontVariantName = font.name;

        if (pathParts.length > 1) {
            fontVariantName = pathParts.pop();
            groupName = pathParts.join('/');
        }

        if (!groups[groupName]) groups[groupName] = [];
        groups[groupName].push({
            id: cssFontId,
            displayName: `${fontVariantName} (${font.ext.toUpperCase().replace('.', '')})`
        });
    });

    dynamicFontsStyle.innerHTML = styleRules;

    Object.keys(groups).forEach(groupName => {
        const optGroup = document.createElement('optgroup');
        optGroup.label = groupName;

        groups[groupName].forEach(font => {
            const option = document.createElement('option');
            option.value = font.id;
            option.textContent = font.displayName;
            optGroup.appendChild(option);
        });
        fontSelect.appendChild(optGroup);
    });

    if (fontList.some(f => f.name.replace(/[\/\s\.]/g, '-') === currentSelection)) {
        fontSelect.value = currentSelection;
    } else {
        fontSelect.selectedIndex = 0;
    }

    updatePreviewStyle();
});

fontSelect.addEventListener('change', updatePreviewStyle);
fontSizeSelect.addEventListener('change', updatePreviewStyle);

function updatePreviewStyle() {
    const selectedFont = fontSelect.value;
    const selectedSize = fontSizeSelect.value;
    
    testerInput.style.fontFamily = selectedFont ? `'${selectedFont}'` : 'initial';
    testerInput.style.fontSize = selectedSize;
}

// 2. LAYOUT EDITOR LOGIC ACTIONS
function executeCmd(command, value = null) {
    document.execCommand(command, false, value);
    testerInput.focus();
    checkButtonStates();
}

btnBold.addEventListener('click', () => executeCmd('bold'));
btnItalic.addEventListener('click', () => executeCmd('italic'));
btnUnderline.addEventListener('click', () => executeCmd('underline'));
btnStrike.addEventListener('click', () => executeCmd('strikeThrough'));

formatBlock.addEventListener('change', (e) => {
    executeCmd('formatBlock', e.target.value);
});

listSelect.addEventListener('change', (e) => {
    const val = e.target.value;
    if (val === 'unordered') executeCmd('insertUnorderedList');
    if (val === 'ordered') executeCmd('insertOrderedList');
    listSelect.value = ""; 
});

// 3. CURSOR SELECTION HIGHLIGHT MONITORS
function checkButtonStates() {
    toggleButtonState(btnBold, document.queryCommandState('bold'));
    toggleButtonState(btnItalic, document.queryCommandState('italic'));
    toggleButtonState(btnUnderline, document.queryCommandState('underline'));
    toggleButtonState(btnStrike, document.queryCommandState('strikeThrough'));

    if (document.activeElement === testerInput) {
        const parentTagName = document.getSelection().anchorNode?.parentElement?.tagName.toLowerCase();
        if (['h1', 'h2', 'h3', 'p'].includes(parentTagName)) {
            formatBlock.value = parentTagName;
        }
    }
}

function toggleButtonState(element, isActive) {
    if (isActive) element.classList.add('active');
    else element.classList.remove('active');
}

document.addEventListener('selectionchange', () => {
    if (document.activeElement === testerInput) checkButtonStates();
});

// 4. FRAMECORE IPC CONTROLS
document.getElementById('win-min').addEventListener('click', () => ipcRenderer.send('window-minimize'));
document.getElementById('win-max').addEventListener('click', () => ipcRenderer.send('window-maximize'));
document.getElementById('win-close').addEventListener('click', () => ipcRenderer.send('window-close'));


// 5. TRUE WINDOWS-STYLE MENU BAR LOGIC
menuDotsToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    const showing = appMenuBar.classList.toggle('show');
    menuDotsToggle.classList.toggle('active', showing);
    if (!showing) resetMenuDropdowns();
});

// Setup click and hover listeners across File, Edit, View headers
menuContainers.forEach(container => {
    const trigger = container.querySelector('.menu-trigger-item');
    
    // Toggle menu dropdown open on head click
    trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        if (container.classList.contains('active')) {
            container.classList.remove('active');
            isMenuBarActive = false;
        } else {
            resetMenuDropdowns();
            container.classList.add('active');
            isMenuBarActive = true;
        }
    });

    // Windows behavior: if a menu is already open, hovering over another header instantly shifts focus
    trigger.addEventListener('mouseenter', () => {
        if (isMenuBarActive) {
            resetMenuDropdowns();
            container.classList.add('active');
        }
    });
});

function resetMenuDropdowns() {
    menuContainers.forEach(c => c.classList.remove('active'));
}

// Close submenus on global backdrop window selection clicks
window.addEventListener('click', () => {
    resetMenuDropdowns();
    isMenuBarActive = false;
});


// 6. SUBMENU TRIGGER SELECTION HOOKS
document.getElementById('menu-new').addEventListener('click', () => { testerInput.innerHTML = ''; });
document.getElementById('menu-clear').addEventListener('click', () => { testerInput.innerHTML = ''; });
document.getElementById('menu-exit').addEventListener('click', () => ipcRenderer.send('window-close'));
document.getElementById('menu-undo').addEventListener('click', () => executeCmd('undo'));
document.getElementById('menu-redo').addEventListener('click', () => executeCmd('redo'));

// View Adjustments (App Content Zooming Scale Mechanics)
let currentZoom = 1;
document.getElementById('menu-zoom-in').addEventListener('click', () => {
    currentZoom += 0.1;
    testerInput.style.transform = `scale(${currentZoom})`;
    testerInput.style.transformOrigin = 'top left';
});
document.getElementById('menu-zoom-out').addEventListener('click', () => {
    if (currentZoom > 0.5) {
        currentZoom -= 0.1;
        testerInput.style.transform = `scale(${currentZoom})`;
        testerInput.style.transformOrigin = 'top left';
    }
});
document.getElementById('menu-zoom-reset').addEventListener('click', () => {
    currentZoom = 1;
    testerInput.style.transform = 'none';
});