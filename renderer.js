const { ipcRenderer } = require('electron');

const fontSelect = document.getElementById('font-select');
const testerInput = document.getElementById('tester-input');
const dynamicFontsStyle = document.getElementById('dynamic-fonts');

// Helper to get correct format hint for CSS @font-face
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

ipcRenderer.on('fonts-updated', (event, fontList) => {
    const currentSelection = fontSelect.value;

    fontSelect.innerHTML = '';
    dynamicFontsStyle.innerHTML = '';

    if (fontList.length === 0) {
        fontSelect.innerHTML = '<option value="">-- No fonts found in folder --</option>';
        testerInput.style.fontFamily = 'initial';
        return;
    }

    let styleRules = '';

    fontList.forEach(font => {
        const safePath = font.path.replace(/\\/g, '/');
        // Standardize the CSS ID safely ignoring slashes, dots, and spaces
        const cssFontId = font.name.replace(/[\/\s\.]/g, '-'); 
        const formatHint = getFontFormatHint(font.ext);
        
        styleRules += `
            @font-face {
                font-family: '${cssFontId}';
                src: url('file://${safePath}') ${formatHint};
            }
        `;

        const option = document.createElement('option');
        option.value = cssFontId;
        // Display the subfolder layout + format type badge in the dropdown
        option.textContent = `${font.name} (${font.ext.toUpperCase().replace('.', '')})`; 
        fontSelect.appendChild(option);
    });

    dynamicFontsStyle.innerHTML = styleRules;

    if (fontList.some(f => f.name.replace(/[\/\s\.]/g, '-') === currentSelection)) {
        fontSelect.value = currentSelection;
    } else {
        fontSelect.selectedIndex = 0;
    }

    updatePreviewFont();
});

fontSelect.addEventListener('change', updatePreviewFont);

function updatePreviewFont() {
    const selectedFont = fontSelect.value;
    if (selectedFont) {
        testerInput.style.fontFamily = `'${selectedFont}'`;
    } else {
        testerInput.style.fontFamily = 'initial';
    }
}