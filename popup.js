/**
 * Password Safety Checker - Popup Script
 * Manages extension settings and state.
 */

document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.getElementById('enableToggle');

    // Load current state
    chrome.storage.local.get(['enabled'], (result) => {
        // Default to enabled if not set
        toggle.checked = result.enabled !== false;
    });

    // Save state on change
    toggle.addEventListener('change', () => {
        const isEnabled = toggle.checked;
        chrome.storage.local.set({ enabled: isEnabled });
        
        // Update current tab immediately (optional but smoother)
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (tabs[0]) {
                // We don't necessarily need to send a message because the content script
                // is already listening for storage changes.
            }
        });
    });

    // --- Password Generator Logic ---
    const genInput = document.getElementById('generatedPass');
    const genBtn = document.getElementById('generateBtn');
    const copyBtn = document.getElementById('copyBtn');

    function generatePassword(length = 16) {
        const charset = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+~`|}{[]:;?><,./-=";
        let retVal = "";
        for (let i = 0; i < length; ++i) {
            retVal += charset.charAt(Math.floor(Math.random() * charset.length));
        }
        return retVal;
    }

    genBtn.addEventListener('click', () => {
        const pass = generatePassword();
        genInput.value = pass;
        copyBtn.style.display = 'block';
        copyBtn.innerText = 'Copy to Clipboard';
    });

    copyBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(genInput.value).then(() => {
            copyBtn.innerText = '✅ Copied!';
            setTimeout(() => {
                copyBtn.innerText = 'Copy to Clipboard';
            }, 2000);
        });
    });
});
