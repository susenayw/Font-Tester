const { ipcRenderer } = require('electron');

const fontSelect = document.getElementById('font-select');
const testerInput = document.getElementById('tester-input');
const dynamicFontsStyle = document.getElementById('dynamic-fonts');

// Listen for font updates from the main process
ipcRenderer.on('fonts-updated', (event, fontList) => {
    // Keep track of currently selected font to restore it if it still exists
    const currentSelection = fontSelect.value;

    // Reset UI elements
    fontSelect.innerHTML = '';
    dynamicFontsStyle.innerHTML = '';

    if (fontList.length === 0) {
        fontSelect.innerHTML = '<option value="">-- No fonts found in folder --</option>';
        testerInput.style.fontFamily = 'initial';
        return;
    }

    let styleRules = '';

    fontList.forEach(font => {
        // Escape backslashes for Windows file paths
        const safePath = font.path.replace(/\\/g, '/');
        
        // 1. Inject @font-face rule into the hidden style tag
        styleRules += `
            @font-face {
                font-family: '${font.name}';
                src: url('file://${safePath}');
            }
        `;

        // 2. Add option to the dropdown selector
        const option = document.createElement('option');
        option.value = font.name;
        option.textContent = font.name;
        fontSelect.appendChild(option);
    });

    dynamicFontsStyle.innerHTML = styleRules;

    // Restore selection or default to the first available font
    if (fontList.some(f => f.name === currentSelection)) {
        fontSelect.value = currentSelection;
    } else {
        fontSelect.selectedIndex = 0;
    }

    // Trigger font change update
    updatePreviewFont();
});

// Update input text style when user changes the dropdown selection
fontSelect.addEventListener('change', updatePreviewFont);

function updatePreviewFont() {
    const selectedFont = fontSelect.value;
    if (selectedFont) {
        testerInput.style.fontFamily = `'${selectedFont}'`;
    } else {
        testerInput.style.fontFamily = 'initial';
    }
}