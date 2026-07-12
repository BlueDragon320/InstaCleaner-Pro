document.addEventListener('DOMContentLoaded', () => {
  const statusVal = document.getElementById('statusVal');
  const likesCountVal = document.getElementById('likesCountVal');
  const commentsCountVal = document.getElementById('commentsCountVal');
  const logBox = document.getElementById('logBox');
  const stopContainer = document.getElementById('stopContainer');
  const stopBtn = document.getElementById('stopBtn');
  const toggleBtn = document.getElementById('btnToggleSidebar');
  const isIframe = window.self !== window.top;

  if (isIframe) {
    document.body.classList.add('sidebar-mode');
    toggleBtn.textContent = 'Undock / Close Sidebar';
    toggleBtn.style.background = 'var(--danger-gradient)';
    toggleBtn.style.borderColor = 'transparent';
    toggleBtn.style.color = '#white';
  }

  toggleBtn.addEventListener('click', () => {
    if (isIframe) {
      window.parent.postMessage({ action: 'closeSidebar' }, '*');
    } else {
      sendToActiveTab('toggleSidebar');
      window.close();
    }
  });

  // Helper to append log
  function log(msg) {
    logBox.textContent = msg;
    console.log(`[Popup Log]: ${msg}`);
  }

  // Get active Instagram tab and send message
  function sendToActiveTab(action, data = {}) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const activeTab = tabs[0];
      if (activeTab && activeTab.url && activeTab.url.includes('instagram.com')) {
        chrome.tabs.sendMessage(activeTab.id, { action, ...data }, (response) => {
          if (chrome.runtime.lastError) {
            log("Content script not ready. Try refreshing the Instagram page.");
          }
        });
      } else {
        // Find any Instagram tab
        chrome.tabs.query({ url: '*://*.instagram.com/*' }, (allTabs) => {
          if (allTabs.length > 0) {
            // Activate the first Instagram tab
            chrome.tabs.update(allTabs[0].id, { active: true }, (tab) => {
              chrome.tabs.sendMessage(tab.id, { action, ...data });
            });
            log("Switched to active Instagram tab.");
          } else {
            // No Instagram tab open, create one and go to target
            let targetUrl = 'https://www.instagram.com/';
            if (action.includes('Likes')) {
              targetUrl = 'https://www.instagram.com/your_activity/interactions/likes/';
            } else if (action.includes('Comments')) {
              targetUrl = 'https://www.instagram.com/your_activity/interactions/comments/';
            }
            chrome.tabs.create({ url: targetUrl });
            log("Opening Instagram Your Activity page...");
          }
        });
      }
    });
  }

  // Actions
  const limitInput = document.getElementById('limitInput');

  function getLimitValue() {
    let val = parseInt(limitInput.value);
    if (isNaN(val) || val < 1) val = 1;
    limitInput.value = val;
    return val;
  }

  document.getElementById('btnCleanBoth').addEventListener('click', () => {
    const limit = getLimitValue();
    sendToActiveTab('startLikesAutomation', { limit, nextActionType: 'comments' });
  });

  document.getElementById('btnUnlikeRecent').addEventListener('click', () => {
    const limit = getLimitValue();
    sendToActiveTab('startLikesAutomation', { limit });
  });

  document.getElementById('btnUnlikeAll').addEventListener('click', () => {
    sendToActiveTab('startLikesAutomation', { limit: null });
  });

  document.getElementById('btnDeleteRecent').addEventListener('click', () => {
    const limit = getLimitValue();
    sendToActiveTab('startCommentsAutomation', { limit });
  });

  document.getElementById('btnDeleteAll').addEventListener('click', () => {
    sendToActiveTab('startCommentsAutomation', { limit: null });
  });

  stopBtn.addEventListener('click', () => {
    sendToActiveTab('stopAutomation');
  });

  // Listen for progress updates from content script
  chrome.runtime.onMessage.addListener((message) => {
    if (message.action === 'statusUpdate') {
      statusVal.textContent = message.status;
      if (message.status.toLowerCase() === 'idle') {
        statusVal.className = 'status-value idle';
        stopContainer.classList.remove('active');
      } else {
        statusVal.className = 'status-value running';
        stopContainer.classList.add('active');
      }
      likesCountVal.textContent = message.likesProcessed || 0;
      commentsCountVal.textContent = message.commentsProcessed || 0;
      if (message.log) {
        log(message.log);
      }
    }
  });

  // Query status on popup load
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const activeTab = tabs[0];
    if (activeTab && activeTab.id) {
      chrome.tabs.sendMessage(activeTab.id, { action: 'queryStatus' }, (response) => {
        if (response) {
          statusVal.textContent = response.status;
          likesCountVal.textContent = response.likesProcessed || 0;
          commentsCountVal.textContent = response.commentsProcessed || 0;
          if (response.status.toLowerCase() !== 'idle') {
            statusVal.className = 'status-value running';
            stopContainer.classList.add('active');
          }
        }
      });
    }
  });
});
