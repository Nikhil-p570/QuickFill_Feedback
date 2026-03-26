document.querySelectorAll('.rating-btn').forEach(button => {
    button.addEventListener('click', () => {
        const ratingValue = button.getAttribute('data-value');
        fillForm(ratingValue);
    });
});

document.getElementById('clear-btn').addEventListener('click', () => {
    fillForm("");
});

async function fillForm(value) {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    // Check if we can access the tab
    if (!tab || !tab.url || tab.url.startsWith('chrome://')) {
        showStatus("Cannot run on this page", true);
        return;
    }

    chrome.scripting.executeScript({
        target: { tabId: tab.id, allFrames: true },
        func: (val) => {
            const inputs = document.querySelectorAll("input");
            let count = 0;
            inputs.forEach(input => {
                const type = (input.getAttribute('type') || 'text').toLowerCase();
                const isTextual = ['text', 'number', 'tel', 'email'].includes(type);
                
                // Visible, not read-only, and either a text input or has no type (defaults to text)
                if (isTextual && input.offsetParent !== null && !input.readOnly && !input.disabled) {
                    input.value = val;
                    // Trigger events for reactive frameworks
                    input.dispatchEvent(new Event('input', { bubbles: true }));
                    input.dispatchEvent(new Event('change', { bubbles: true }));
                    count++;
                }
            });
            return count;
        },
        args: [value]
    }, (results) => {
        if (chrome.runtime.lastError) {
            showStatus("Error: " + chrome.runtime.lastError.message, true);
        } else {
            // Aggregate results from all frames
            let total = 0;
            if (results && Array.isArray(results)) {
                results.forEach(res => {
                    if (res && typeof res.result === 'number') {
                        total += res.result;
                    }
                });
            }
            showStatus(`Filled ${total} fields!`);
        }
    });
}

function showStatus(msg, isError = false) {
    const status = document.getElementById('status');
    status.innerText = msg;
    status.style.color = isError ? "#ef4444" : "#10b981";
    setTimeout(() => status.innerText = "", 3000);
}
