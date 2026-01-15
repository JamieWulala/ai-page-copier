document.addEventListener('DOMContentLoaded', () => {
  const copyBtn = document.getElementById('copyBtn');
  const status = document.getElementById('status');

  copyBtn.addEventListener('click', async () => {
    try {
      // Get the active tab
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      if (!tab?.id) {
        showStatus('error', 'Could not access current tab');
        return;
      }

      // Check if we can inject into this tab
      if (tab.url?.startsWith('chrome://') || tab.url?.startsWith('chrome-extension://')) {
        showStatus('error', 'Cannot extract from browser pages');
        return;
      }

      copyBtn.disabled = true;
      copyBtn.textContent = 'Extracting...';

      // Inject and execute the content script
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content.js']
      });

      const content = results[0]?.result;

      if (!content) {
        showStatus('error', 'No content extracted');
        copyBtn.disabled = false;
        copyBtn.innerHTML = `
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
          </svg>
          Copy Page Content
        `;
        return;
      }

      // Copy to clipboard
      await navigator.clipboard.writeText(content);

      // Show success
      const charCount = content.length;
      const wordCount = content.split(/\s+/).filter(w => w).length;

      copyBtn.classList.add('success');
      copyBtn.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
        Copied!
      `;

      showStatus('success', `${wordCount.toLocaleString()} words (${charCount.toLocaleString()} chars)`);

      // Reset button after delay
      setTimeout(() => {
        copyBtn.classList.remove('success');
        copyBtn.disabled = false;
        copyBtn.innerHTML = `
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
          </svg>
          Copy Page Content
        `;
      }, 2000);

    } catch (error) {
      console.error('Error:', error);
      copyBtn.classList.add('error');
      showStatus('error', error.message || 'Failed to extract content');

      setTimeout(() => {
        copyBtn.classList.remove('error');
        copyBtn.disabled = false;
        copyBtn.innerHTML = `
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
          </svg>
          Copy Page Content
        `;
      }, 2000);
    }
  });

  function showStatus(type, message) {
    status.className = `show ${type}`;
    status.textContent = message;
  }
});
