const { ipcRenderer } = require('electron');

const fontSelect = document.getElementById('font-select');
const testerInput = document.getElementById('tester-input');
const dynamicFontsStyle = document.getElementById('dynamic-fonts');
const formatBlock = document.getElementById('format-block');
const fontSizeSelect = document.getElementById('font-size');
const listSelect = document.getElementById('list-select');

// Buttons needing active state indicators
const btnBold = document.getElementById('btn-bold');
const btnItalic = document.getElementById('btn-italic');
const btnUnderline = document.getElementById('btn-underline');
const btnStrike = document.getElementById('btn-strike');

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

// 1. FONT FILE SCANNER & NESTED FOLDER GROUPS
ipcRenderer.on('fonts-updated', (event, fontList) => {
    const currentSelection = fontSelect.value;

    fontSelect.innerHTML = '';
    dynamicFontsStyle.innerHTML = '';

    if (fontList.length === 0) {
        fontSelect.innerHTML = '<option value="">-- No fonts detected in workspace --</option>';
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

// Update canvas styling profile globally
fontSelect.addEventListener('change', updatePreviewStyle);
fontSizeSelect.addEventListener('change', updatePreviewStyle);

function updatePreviewStyle() {
    const selectedFont = fontSelect.value;
    const selectedSize = fontSizeSelect.value;
    
    testerInput.style.fontFamily = selectedFont ? `'${selectedFont}'` : 'initial';
    testerInput.style.fontSize = selectedSize;
}

// 2. TEXT EDITOR & CONTEXT CONTROLLER
function executeCmd(command, value = null) {
    document.execCommand(command, false, value);
    testerInput.focus();
    checkButtonStates(); // Force check instantly after a click
}

// Format Actions
btnBold.addEventListener('click', () => executeCmd('bold'));
btnItalic.addEventListener('click', () => executeCmd('italic'));
btnUnderline.addEventListener('click', () => executeCmd('underline'));
btnStrike.addEventListener('click', () => executeCmd('strikeThrough'));

formatBlock.addEventListener('change', (e) => {
    executeCmd('formatBlock', e.target.value);
});

// Combined List Actions
listSelect.addEventListener('change', (e) => {
    const val = e.target.value;
    if (val === 'unordered') {
        executeCmd('insertUnorderedList');
    } else if (val === 'ordered') {
        executeCmd('insertOrderedList');
    }
    listSelect.value = ""; // Reset menu indicator view index boundary
});

// 3. SELECTION STATE TRACKER (Indicator Controller)
function checkButtonStates() {
    // Check states using standard browser engine commands
    toggleButtonState(btnBold, document.queryCommandState('bold'));
    toggleButtonState(btnItalic, document.queryCommandState('italic'));
    toggleButtonState(btnUnderline, document.queryCommandState('underline'));
    toggleButtonState(btnStrike, document.queryCommandState('strikeThrough'));

    // Synchronize Heading drop-down indicator status
    if (document.activeElement === testerInput) {
        const parentTagName = document.getSelection().anchorNode?.parentElement?.tagName.toLowerCase();
        if (['h1', 'h2', 'h3', 'p'].includes(parentTagName)) {
            formatBlock.value = parentTagName;
        }
    }
}

function toggleButtonState(element, isActive) {
    if (isActive) {
        element.classList.add('active');
    } else {
        element.classList.remove('active');
    }
}

// Fire state checkers when clicking or typing inside the window canvas
document.addEventListener('selectionchange', () => {
    if (document.activeElement === testerInput) {
        checkButtonStates();
    }
});