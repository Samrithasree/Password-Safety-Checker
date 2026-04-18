/**
 * Password Safety Checker - Content Script (God Mode)
 * Intelligent phishing protection and on-page helpers.
 */

(function() {
    console.log("Password Safety Checker: Content script loaded!");
    let isEnabled = true;
    let hideTimeout;
    let debounceTimeout;
    const COMMON_PASSWORDS = ['123456', 'password', 'qwerty', '12345', '12345678', '123456789', 'admin', '1234', '111111'];
    
    // Top domains for phishing protection
    const TOP_DOMAINS = [
        'google.com', 'facebook.com', 'amazon.com', 'apple.com', 'netflix.com', 
        'github.com', 'microsoft.com', 'instagram.com', 'twitter.com', 'linkedin.com',
        'paypal.com', 'chase.com', 'bankofamerica.com', 'wellsfargo.com', 'reddit.com'
    ];

    // Load initial state
    chrome.storage.local.get(['enabled', 'trustedDomains'], (result) => {
        isEnabled = result.enabled !== false;
        if (isEnabled) {
            checkPhishing(result.trustedDomains || []);
        }
    });

    /**
     * Levenshtein Distance for Phishing Detection
     */
    function getLevenshteinDistance(a, b) {
        if (a.length === 0) return b.length;
        if (b.length === 0) return a.length;
        const matrix = [];
        for (let i = 0; i <= b.length; i++) matrix[i] = [i];
        for (let j = 0; j <= a.length; j++) matrix[0][j] = j;
        for (let i = 1; i <= b.length; i++) {
            for (let j = 1; j <= a.length; j++) {
                if (b.charAt(i - 1) === a.charAt(j - 1)) {
                    matrix[i][j] = matrix[i - 1][j - 1];
                } else {
                    matrix[i][j] = Math.min(matrix[i - 1][j - 1] + 1, matrix[i][j - 1] + 1, matrix[i - 1][j] + 1);
                }
            }
        }
        return matrix[b.length][a.length];
    }

    function checkPhishing(trustedDomains) {
        const currentHost = window.location.hostname.toLowerCase().replace('www.', '');
        if (trustedDomains.includes(currentHost)) return;

        for (const top of TOP_DOMAINS) {
            if (currentHost === top) return;
            const distance = getLevenshteinDistance(currentHost, top);
            
            // If distance is small (1 or 2 edits) and it's not the actual site
            if (distance > 0 && distance <= 2) {
                showPhishingAlert(top);
                break;
            }
        }
    }

    function showPhishingAlert(targetSite) {
        const banner = document.createElement('div');
        banner.className = 'ps-phishing-banner';
        banner.innerHTML = `
            ⚠️ WARNING: This site looks similar to <b>${targetSite}</b> but is NOT verified. Be careful with your password!
            <button id="ps-trust-site">I trust this site</button>
        `;
        document.body.prepend(banner);
        
        document.getElementById('ps-trust-site').onclick = () => {
            const currentHost = window.location.hostname.toLowerCase().replace('www.', '');
            chrome.storage.local.get(['trustedDomains'], (res) => {
                const list = res.trustedDomains || [];
                list.push(currentHost);
                chrome.storage.local.set({ trustedDomains: list });
                banner.remove();
            });
        };
    }

    async function sha1(str) {
        const buffer = new TextEncoder().encode(str);
        const hashBuffer = await crypto.subtle.digest('SHA-1', buffer);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        return hashArray.map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
    }

    async function checkPwned(password) {
        if (password.length < 6) return 0;
        try {
            const hash = await sha1(password);
            const prefix = hash.slice(0, 5);
            const suffix = hash.slice(5);
            const response = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`);
            if (!response.ok) return 0;
            const text = await response.text();
            const lines = text.split('\n');
            for (const line of lines) {
                const [s, count] = line.trim().split(':');
                if (s === suffix) return parseInt(count);
            }
        } catch (err) {}
        return 0;
    }

    async function analyzePassword(password) {
        if (!password) return { score: '', percent: 0, suggestions: [], breachCount: 0 };
        const suggestions = [];
        const length = password.length;
        const hasUpper = /[A-Z]/.test(password);
        const hasLower = /[a-z]/.test(password);
        const hasNumber = /[0-9]/.test(password);
        const hasSpecial = /[^A-Za-z0-9]/.test(password);
        let score = 'weak';
        let percent = 20;
        const isCommon = COMMON_PASSWORDS.includes(password.toLowerCase());
        const breachCount = await checkPwned(password);
        if (length < 6 || isCommon || breachCount > 0) {
            score = 'weak';
            percent = breachCount > 0 ? 10 : 30;
            if (length < 6) suggestions.push('Length too short.');
            if (isCommon) suggestions.push('Common password.');
            if (breachCount > 0) suggestions.push(`Breached ${breachCount.toLocaleString()} times!`);
        } else if (length >= 8 && hasUpper && hasLower && hasNumber && hasSpecial) {
            score = 'strong';
            percent = 100;
        } else {
            score = 'medium';
            percent = 60;
            if (length < 8) suggestions.push('Aim for 12+ characters.');
            if (!hasUpper || !hasLower || !hasNumber || !hasSpecial) suggestions.push('Add more complexity.');
        }
        return { score, percent, suggestions, breachCount };
    }

    function updateTooltip(input, analysis) {
        if (!isEnabled || !analysis.score) {
            removeTooltip(input);
            return;
        }
        const tooltipId = 'ps-checker-tooltip-' + (input.name || input.id || 'unnamed');
        let tooltip = document.getElementById(tooltipId);
        if (!tooltip) {
            tooltip = document.createElement('div');
            tooltip.id = tooltipId;
            tooltip.className = 'ps-checker-tooltip';
            document.body.appendChild(tooltip);
        }
        const rect = input.getBoundingClientRect();
        tooltip.style.top = (rect.bottom + window.scrollY + 5) + 'px';
        tooltip.style.left = (rect.left + window.scrollX) + 'px';
        const colorMap = { 'weak': '#ff4757', 'medium': '#ffa502', 'strong': '#2ed573' };
        const labelMap = { 'weak': 'Weak ❌', 'medium': 'Medium ⚠️', 'strong': 'Strong ✅' };
        if (analysis.breachCount > 0) tooltip.classList.add('ps-breached');
        else tooltip.classList.remove('ps-breached');
        tooltip.innerHTML = `
            ${analysis.breachCount > 0 ? '<div class="ps-breached-msg">⚠️ LEAKED</div>' : `<div class="ps-header" style="color: ${colorMap[analysis.score]}">${labelMap[analysis.score]}</div>`}
            <div class="ps-strength-bar-container"><div class="ps-strength-bar" style="width: ${analysis.percent}%; background-color: ${colorMap[analysis.score]}"></div></div>
            ${analysis.suggestions.length > 0 ? `<div class="ps-suggestions">${analysis.suggestions.map(s => `<div>• ${s}</div>`).join('')}</div>` : ''}
        `;
        tooltip.style.display = 'block';
        clearTimeout(hideTimeout);
        hideTimeout = setTimeout(() => { tooltip.style.display = 'none'; }, 5000);
    }

    function removeTooltip(input) {
        const id = 'ps-checker-tooltip-' + (input.name || input.id || 'unnamed');
        const tooltip = document.getElementById(id);
        if (tooltip) tooltip.style.display = 'none';
    }

    function injectQuickGen(input) {
        if (!isEnabled || input.dataset.psSparkleAttached) return;
        const sparkle = document.createElement('button');
        sparkle.className = 'ps-gen-sparkle';
        sparkle.innerHTML = '✨';
        sparkle.title = 'Generate Pro Password';
        document.body.appendChild(sparkle);

        function positionSparkle() {
            const rect = input.getBoundingClientRect();
            sparkle.style.top = (rect.top + window.scrollY + rect.height / 2) + 'px';
            sparkle.style.left = (rect.left + window.scrollX + rect.width - 50) + 'px';
        }

        positionSparkle();
        window.addEventListener('resize', positionSparkle);

        sparkle.onclick = (e) => {
            e.preventDefault(); e.stopPropagation();
            const charset = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()";
            let pass = "";
            for (let i = 0; i < 16; i++) pass += charset.charAt(Math.floor(Math.random() * charset.length));
            input.value = pass;
            input.dispatchEvent(new Event('input', { bubbles: true }));
            sparkle.style.display = 'none'; // Hide after use
        };

        input.addEventListener('focus', () => { if (!input.value) sparkle.style.display = 'block'; });
        input.addEventListener('input', () => { if (input.value) sparkle.style.display = 'none'; });
        input.addEventListener('blur', () => { setTimeout(() => sparkle.style.display = 'none', 100); });
        
        // Initial state
        sparkle.style.display = (document.activeElement === input && !input.value) ? 'block' : 'none';
        
        input.dataset.psSparkleAttached = 'true';
    }

    function injectEyeToggle(input) {
        if (!isEnabled || input.dataset.psEyeAttached) return;
        const toggle = document.createElement('button');
        toggle.className = 'ps-eye-toggle';
        toggle.innerHTML = '👁️';
        document.body.appendChild(toggle);
        function positionToggle() {
            const rect = input.getBoundingClientRect();
            toggle.style.top = (rect.top + window.scrollY + rect.height / 2) + 'px';
            toggle.style.left = (rect.left + window.scrollX + rect.width - 25) + 'px';
        }
        positionToggle();
        window.addEventListener('resize', positionToggle);
        toggle.onclick = (e) => {
            e.preventDefault(); e.stopPropagation();
            if (input.type === 'password') { input.type = 'text'; toggle.innerHTML = '🙈'; }
            else { input.type = 'password'; toggle.innerHTML = '👁️'; }
        };
        input.dataset.psEyeAttached = 'true';
    }

    function attachToPasswordFields() {
        if (!isEnabled) return;
        const fields = document.querySelectorAll('input[type="password"]');
        console.log(`Password Safety Checker: Found ${fields.length} password fields.`);
        fields.forEach(field => {
            if (field.dataset.psAttached) return;
            field.addEventListener('input', (e) => {
                clearTimeout(debounceTimeout);
                debounceTimeout = setTimeout(() => handleInput(field), 400);
            });
            field.addEventListener('focus', () => handleInput(field));
            injectEyeToggle(field);
            injectQuickGen(field);
            field.dataset.psAttached = 'true';
        });
    }

    async function handleInput(input) {
        if (!input.value) { removeTooltip(input); return; }
        const analysis = await analyzePassword(input.value);
        updateTooltip(input, analysis);
    }

    attachToPasswordFields();
    new MutationObserver(() => attachToPasswordFields()).observe(document.body, { childList: true, subtree: true });
})();
