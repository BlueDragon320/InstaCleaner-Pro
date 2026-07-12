// Create style element to hold our rules dynamically
const styleEl = document.createElement('style');
styleEl.id = 'instacleaner-styles';

// Inject stylesheet immediately into the document root
if (document.documentElement) {
  document.documentElement.appendChild(styleEl);
} else {
  const observer = new MutationObserver(() => {
    if (document.documentElement) {
      document.documentElement.appendChild(styleEl);
      observer.disconnect();
    }
  });
  observer.observe(document, { childList: true, subtree: true });
}

// Current state
let settings = {
  hideLikes: false,
  hideComments: false
};

// Update CSS rules based on settings
function updateCSS() {
  let css = '';
  if (settings.hideLikes) {
    css += `
      .instacleaner-likes-container {
        display: none !important;
      }
    `;
  }
  if (settings.hideComments) {
    css += `
      .instacleaner-comments-button,
      .instacleaner-comment-input,
      .instacleaner-comment-item,
      /* Common Instagram comment section class names */
      ul._a9z6,
      li._a9zs,
      div[role="presentation"] > ul > div,
      /* Comment rows on reels and post details */
      .x78zum5.xdt5ytf.x1iyjqo2.xs83m0k.x150jy0e.x1h0ha7o {
        display: none !important;
      }
    `;
  }
  styleEl.textContent = css;
}

// Tag likes in the DOM
function tagLikes() {
  if (!settings.hideLikes) return;

  // 1. Target "liked by" links
  const likeLinks = document.querySelectorAll('a[href*="/liked_by/"]');
  likeLinks.forEach(link => {
    let parent = link.parentElement;
    for (let i = 0; i < 4; i++) {
      if (parent && (parent.tagName === 'DIV' || parent.tagName === 'SECTION')) {
        parent.classList.add('instacleaner-likes-container');
      }
      parent = parent ? parent.parentElement : null;
    }
  });

  // 2. Target text nodes matching "likes"
  const elements = document.querySelectorAll('span, button, div, a');
  elements.forEach(el => {
    if (el.children.length === 0 && el.textContent) {
      const text = el.textContent.trim().toLowerCase();
      // Match "1,234 likes", "1 like", "others"
      if (/^\d[\d,]* likes?$/.test(text) || text.includes('liked by') || text === 'likes' || text === 'view likes') {
        el.classList.add('instacleaner-likes-container');
        let parent = el.parentElement;
        for (let i = 0; i < 2; i++) {
          if (parent) {
            parent.classList.add('instacleaner-likes-container');
            parent = parent.parentElement;
          }
        }
      }
    }
  });
}

// Tag comments in the DOM
function tagComments() {
  if (!settings.hideComments) return;

  // 1. Target "View all X comments" buttons/links
  const elements = document.querySelectorAll('span, button, div, a');
  elements.forEach(el => {
    if (el.children.length === 0 && el.textContent) {
      const text = el.textContent.trim().toLowerCase();
      if (text.includes('view all') && text.includes('comment')) {
        el.classList.add('instacleaner-comments-button');
        let parent = el.parentElement;
        if (parent) parent.classList.add('instacleaner-comments-button');
      }
    }
  });

  // 2. Target comment input section
  const textareas = document.querySelectorAll('textarea[placeholder*="comment" i], textarea[placeholder*="Comment" i]');
  textareas.forEach(textarea => {
    const form = textarea.closest('form');
    if (form) {
      form.classList.add('instacleaner-comment-input');
    } else {
      textarea.classList.add('instacleaner-comment-input');
    }
    // Also tag parent containers
    let parent = textarea.parentElement;
    for (let i = 0; i < 3; i++) {
      if (parent && parent.tagName === 'DIV') {
        parent.classList.add('instacleaner-comment-input');
        parent = parent.parentElement;
      }
    }
  });

  // 3. Target comment items based on "Reply" or "See translation" actions
  const actionLabels = ['reply', 'see translation', 'view replies', 'hide replies'];
  const potentialActions = document.querySelectorAll('span, button, div, a');
  potentialActions.forEach(el => {
    if (el.children.length === 0 && el.textContent) {
      const text = el.textContent.trim().toLowerCase();
      if (actionLabels.includes(text)) {
        // Find closest list item or container representing a comment
        const commentItem = el.closest('li') || el.closest('div[role="menuitem"]') || el.closest('ul > div');
        if (commentItem) {
          commentItem.classList.add('instacleaner-comment-item');
        }
      }
    }
  });
}

// Full DOM Scan
function scanDOM() {
  tagLikes();
  tagComments();
}

// Setup MutationObserver to scan new elements as they load
const observer = new MutationObserver((mutations) => {
  let shouldScan = false;
  for (const mutation of mutations) {
    if (mutation.addedNodes.length > 0) {
      shouldScan = true;
      break;
    }
  }
  if (shouldScan) {
    scanDOM();
  }
});

// Load settings and initialize
chrome.storage.local.get(['hideLikes', 'hideComments'], (result) => {
  settings.hideLikes = result.hideLikes ?? false;
  settings.hideComments = result.hideComments ?? false;
  updateCSS();
  
  // Start scanning
  scanDOM();
  observer.observe(document.body || document.documentElement, {
    childList: true,
    subtree: true
  });
});

// Listen for updates from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'updateSettings') {
    if (message.settings.hideLikes !== undefined) {
      settings.hideLikes = message.settings.hideLikes;
    }
    if (message.settings.hideComments !== undefined) {
      settings.hideComments = message.settings.hideComments;
    }
    updateCSS();
    scanDOM();
  }
});


/* ==========================================================================
   ACTIVITY CLEANUP AUTOMATION ENGINE (FAST & BULLETPROOF EDITION)
   ========================================================================== */

let autoState = 'idle'; // 'idle', 'navigating', 'running'
let autoActionType = null; // 'likes' or 'comments'
let autoProcessedCount = 0;
let autoLimitCount = null;
let autoStopFlag = false;
let autoNextActionType = null;
let likesProcessedCount = 0;
let commentsProcessedCount = 0;

const autoDelay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

function sendAutoStatus(logMsg = '') {
  chrome.runtime.sendMessage({
    action: 'statusUpdate',
    status: autoState === 'idle' ? 'Idle' : `Running (${autoActionType})`,
    likesProcessed: likesProcessedCount,
    commentsProcessed: commentsProcessedCount,
    log: logMsg
  }).catch(() => {});
}

function findElementByText(selectors, text) {
  const elements = document.querySelectorAll(selectors);
  for (const el of elements) {
    if (el.textContent && el.textContent.trim().toLowerCase() === text.toLowerCase()) {
      return el;
    }
  }
  return null;
}

function findFooterButton() {
  const btnText = autoActionType === 'likes' ? 'unlike' : 'delete';
  const btns = Array.from(document.querySelectorAll('*'))
    .filter(el => el.children.length === 0 && el.textContent && el.textContent.trim().toLowerCase() === btnText);
  return btns.length > 0 ? btns[0] : null;
}

function findConfirmButton() {
  const targetText = autoActionType === 'likes' ? 'unlike' : 'delete';
  const candidates = Array.from(document.querySelectorAll('*'))
    .filter(el => el.children.length === 0 && el.textContent && el.textContent.trim().toLowerCase() === targetText);
    
  for (const el of candidates) {
    let parent = el.parentElement;
    let depth = 0;
    while (parent && depth < 5) {
      const parentText = parent.textContent || '';
      if (parentText.includes('Cancel') && (parent.className.includes('wbloks_1') || parent.tagName === 'DIV')) {
        // Exclude footer bar by checking selection keywords
        if (!parentText.includes('selected') && !parentText.includes('oldest')) {
          return el;
        }
      }
      parent = parent.parentElement;
      depth++;
    }
  }
}

function findInstagramErrorModalOkButton() {
  const buttons = document.querySelectorAll('button, span, div[role="button"]');
  for (const btn of buttons) {
    const text = (btn.textContent || '').trim().toLowerCase();
    if (text === 'ok' || text === 'dismiss' || text === 'close') {
      let parent = btn.parentElement;
      let depth = 0;
      while (parent && depth < 6) {
        const parentText = parent.textContent || '';
        if (parentText.includes('Something went wrong') || 
            parentText.includes('Something Went Wrong') || 
            parentText.includes('try again')) {
          return btn;
        }
        parent = parent.parentElement;
        depth++;
      }
    }
  }
  return null;
}

async function loadMoreCheckboxes(batchLimit) {
  async function activateSelectionMode() {
    const selectBtn = findElementByText('button, span, div[role="button"]', 'Select');
    if (selectBtn) {
      console.log('[InstaCleaner] Activating selection mode...');
      selectBtn.click();
      await autoDelay(800);
    }
  }

  // Ensure selection mode is active initially
  await activateSelectionMode();

  let checkboxes = document.querySelectorAll('[aria-label="Toggle checkbox"], input[type="checkbox"], div[role="checkbox"]');
  if (checkboxes.length >= batchLimit) {
    return checkboxes;
  }
  
  console.log(`[InstaCleaner] DOM has only ${checkboxes.length}/${batchLimit} checkboxes. Scrolling 1 time...`);
  
  window.scrollTo(0, document.body.scrollHeight);
  const divs = document.querySelectorAll('div');
  for (const d of divs) {
    if (d.scrollHeight > d.clientHeight && (window.getComputedStyle(d).overflowY === 'auto' || window.getComputedStyle(d).overflowY === 'scroll')) {
      d.scrollTop = d.scrollHeight;
    }
  }
  
  console.log('[InstaCleaner] Waiting up to 10 seconds for items to load...');
  for (let i = 0; i < 10; i++) {
    if (autoStopFlag) break;
    await autoDelay(1000);
    
    // Check and activate selection mode if select button appeared after loading finished
    await activateSelectionMode();
    
    checkboxes = document.querySelectorAll('[aria-label="Toggle checkbox"], input[type="checkbox"], div[role="checkbox"]');
    if (checkboxes.length >= batchLimit) {
      console.log(`[InstaCleaner] Items loaded successfully after ${i + 1}s!`);
      break;
    }
  }
  
  return checkboxes;
}

async function runAutoCycle() {
  if (autoStopFlag) {
    autoState = 'idle';
    sendAutoStatus('Automation stopped.');
    return;
  }

  const targetUrl = autoActionType === 'likes'
    ? 'https://www.instagram.com/your_activity/interactions/likes/'
    : 'https://www.instagram.com/your_activity/interactions/comments/';

  if (window.location.href !== targetUrl) {
    autoState = 'navigating';
    sendAutoStatus('Redirecting to activity page...');
    window.location.href = targetUrl;
    return;
  }

  autoState = 'running';
  sendAutoStatus('Settling page...');
  await autoDelay(1500);

  // Click "Select"
  const selectBtn = findElementByText('button, span, div[role="button"]', 'Select');
  if (selectBtn) {
    sendAutoStatus('Entering selection mode...');
    selectBtn.click();
    await autoDelay(800);
  }

  if (autoStopFlag) return;

  // Determine batch limits (locked to 10 at a time)
  let batchLimit = 10;
  if (autoLimitCount !== null) {
    const remaining = autoLimitCount - autoProcessedCount;
    if (remaining <= 0) {
      if (autoNextActionType) {
        const next = autoNextActionType;
        autoActionType = next;
        autoProcessedCount = 0;
        autoState = 'navigating';
        autoNextActionType = null;
        
        const nextUrl = next === 'likes'
          ? 'https://www.instagram.com/your_activity/interactions/likes/'
          : 'https://www.instagram.com/your_activity/interactions/comments/';
          
        sendAutoStatus(`Limit reached. Transitioning to ${next === 'likes' ? 'Likes' : 'Comments'}...`);
        
        chrome.storage.local.set({
          autoState: 'running',
          autoActionType: next,
          autoProcessed: 0,
          autoLimit: autoLimitCount,
          autoNextActionType: null
        }, () => {
          window.location.href = nextUrl;
        });
        return;
      }
      autoState = 'idle';
      sendAutoStatus(`Completed target of ${autoLimitCount} items!`);
      return;
    }
    batchLimit = Math.min(batchLimit, remaining);
  }

  // Find Checkboxes (wait/scroll to load if needed)
  const checkboxes = await loadMoreCheckboxes(batchLimit);
  if (checkboxes.length === 0) {
    if (autoNextActionType) {
      const next = autoNextActionType;
      autoActionType = next;
      autoProcessedCount = 0;
      autoState = 'navigating';
      autoNextActionType = null;
      
      const nextUrl = next === 'likes'
        ? 'https://www.instagram.com/your_activity/interactions/likes/'
        : 'https://www.instagram.com/your_activity/interactions/comments/';
        
      sendAutoStatus(`Exhausted items. Transitioning to ${next === 'likes' ? 'Likes' : 'Comments'}...`);
      
      chrome.storage.local.set({
        autoState: 'running',
        autoActionType: next,
        autoProcessed: 0,
        autoLimit: autoLimitCount,
        autoNextActionType: null
      }, () => {
        window.location.href = nextUrl;
      });
      return;
    }
    autoState = 'idle';
    sendAutoStatus('No items found to select.');
    return;
  }

  const itemsToSelect = Math.min(batchLimit, checkboxes.length);
  sendAutoStatus(`Selecting ${itemsToSelect} items (Fast Mode)...`);

  for (let i = 0; i < itemsToSelect; i++) {
    if (autoStopFlag) return;
    checkboxes[i].click();
    await autoDelay(200 + Math.random() * 100);
  }

  if (autoStopFlag) return;
  await autoDelay(1000);

  // Click Footer Button
  const actionBtn = findFooterButton();
  if (!actionBtn) {
    autoState = 'idle';
    sendAutoStatus(`Failed to find ${autoActionType === 'likes' ? 'Unlike' : 'Delete'} button.`);
    return;
  }

  sendAutoStatus('Clicking action button...');
  actionBtn.click();

  // Poll for confirm button to appear in the modal
  let confirmBtn = null;
  for (let attempt = 0; attempt < 10; attempt++) {
    if (autoStopFlag) return;
    await autoDelay(300);
    confirmBtn = findConfirmButton();
    if (confirmBtn) break;
  }

  if (!confirmBtn) {
    autoState = 'idle';
    sendAutoStatus('Failed to find confirmation modal.');
    return;
  }

  sendAutoStatus('Confirming bulk action...');
  confirmBtn.click();

  // Wait for action to complete and check if "Something went wrong" popup appears
  await autoDelay(2500 + Math.random() * 500);

  const errorModalBtn = findInstagramErrorModalOkButton();
  if (errorModalBtn) {
    sendAutoStatus('Instagram error detected: dismissing popup and retrying last batch...');
    errorModalBtn.click();
    await autoDelay(3000); // Cooldown delay
    runAutoCycle(); // Retry selection & deletion
    return;
  }

  // If no error modal appeared, count as processed successfully
  if (autoActionType === 'likes') {
    likesProcessedCount += itemsToSelect;
  } else if (autoActionType === 'comments') {
    commentsProcessedCount += itemsToSelect;
  }
  autoProcessedCount += itemsToSelect;
  sendAutoStatus(`Processed ${itemsToSelect} items (Total: ${autoProcessedCount})`);

  if (autoLimitCount !== null && autoProcessedCount >= autoLimitCount) {
    if (autoNextActionType) {
      const next = autoNextActionType;
      autoActionType = next;
      autoProcessedCount = 0;
      autoState = 'navigating';
      autoNextActionType = null;
      
      const nextUrl = next === 'likes'
        ? 'https://www.instagram.com/your_activity/interactions/likes/'
        : 'https://www.instagram.com/your_activity/interactions/comments/';
        
      sendAutoStatus(`Limit reached. Transitioning to ${next === 'likes' ? 'Likes' : 'Comments'}...`);
      
      chrome.storage.local.set({
        autoState: 'running',
        autoActionType: next,
        autoProcessed: 0,
        autoLimit: autoLimitCount,
        autoNextActionType: null
      }, () => {
        window.location.href = nextUrl;
      });
      return;
    }
    autoState = 'idle';
    sendAutoStatus(`Finished! Successfully processed ${autoProcessedCount} items.`);
  } else {
    runAutoCycle();
  }
}

// Register Listeners for Extension messaging
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'startLikesAutomation') {
    autoStopFlag = false;
    autoActionType = 'likes';
    autoProcessedCount = 0;
    likesProcessedCount = 0;
    commentsProcessedCount = 0;
    autoLimitCount = message.limit;
    autoNextActionType = message.nextActionType || null;
    runAutoCycle();
    sendResponse({ status: 'Running', likesProcessed: 0, commentsProcessed: 0 });
  } 
  else if (message.action === 'startCommentsAutomation') {
    autoStopFlag = false;
    autoActionType = 'comments';
    autoProcessedCount = 0;
    likesProcessedCount = 0;
    commentsProcessedCount = 0;
    autoLimitCount = message.limit;
    autoNextActionType = message.nextActionType || null;
    runAutoCycle();
    sendResponse({ status: 'Running', likesProcessed: 0, commentsProcessed: 0 });
  } 
  else if (message.action === 'stopAutomation') {
    autoStopFlag = true;
    autoState = 'idle';
    autoNextActionType = null;
    sendAutoStatus('Stopping...');
    sendResponse({ status: 'Stopped' });
  } 
  else if (message.action === 'queryStatus') {
    sendResponse({
      status: autoState === 'idle' ? 'Idle' : `Running (${autoActionType})`,
      likesProcessed: likesProcessedCount,
      commentsProcessed: commentsProcessedCount
    });
  }
  else if (message.action === 'toggleSidebar') {
    toggleSidebar();
    sendResponse({ status: 'Toggled' });
  }
  return true;
});

// Persistence across navigation reloads
window.addEventListener('load', async () => {
  await autoDelay(1000);
  chrome.storage.local.get(['autoState', 'autoActionType', 'autoProcessed', 'autoLimit', 'autoNextActionType', 'likesProcessed', 'commentsProcessed'], (res) => {
    if (res.autoState === 'running' || res.autoState === 'navigating') {
      autoState = 'running';
      autoActionType = res.autoActionType;
      autoProcessedCount = res.autoProcessed || 0;
      autoLimitCount = res.autoLimit;
      autoNextActionType = res.autoNextActionType || null;
      likesProcessedCount = res.likesProcessed || 0;
      commentsProcessedCount = res.commentsProcessed || 0;
      autoStopFlag = false;
      
      chrome.storage.local.remove(['autoState', 'autoActionType', 'autoProcessed', 'autoLimit', 'autoNextActionType', 'likesProcessed', 'commentsProcessed'], () => {
        runAutoCycle();
      });
    }
  });
});

window.addEventListener('beforeunload', () => {
  if (autoState === 'running' || autoState === 'navigating') {
    chrome.storage.local.set({
      autoState: autoState,
      autoActionType: autoActionType,
      autoProcessed: autoProcessedCount,
      autoLimit: autoLimitCount,
      autoNextActionType: autoNextActionType,
      likesProcessed: likesProcessedCount,
      commentsProcessed: commentsProcessedCount
    });
  }
});

/* Sidebar Frame / Floating Panel UI Injection logic */
function removeSidebar() {
  const sidebar = document.getElementById('instacleaner-sidebar-container');
  if (sidebar) {
    sidebar.remove();
    document.documentElement.style.marginRight = '0px';
    document.body.style.marginRight = '0px';
  }
}

function toggleSidebar() {
  const existing = document.getElementById('instacleaner-sidebar-container');
  if (existing) {
    removeSidebar();
    return;
  }
  
  const widthVal = '14vw';
  
  const container = document.createElement('div');
  container.id = 'instacleaner-sidebar-container';
  container.style.cssText = `
    position: fixed !important;
    top: 0 !important;
    right: 0 !important;
    width: ${widthVal} !important;
    min-width: 220px !important;
    max-width: 300px !important;
    height: 100vh !important;
    z-index: 999999999 !important;
    background: #0d0e12 !important;
    border-left: 1px solid rgba(255, 255, 255, 0.1) !important;
    box-shadow: -5px 0 25px rgba(0,0,0,0.5) !important;
    margin: 0 !important;
    padding: 0 !important;
  `;
  
  const iframe = document.createElement('iframe');
  iframe.src = chrome.runtime.getURL('popup.html');
  iframe.style.cssText = `
    width: 100% !important;
    height: 100% !important;
    border: none !important;
    background: transparent !important;
  `;
  
  container.appendChild(iframe);
  document.documentElement.appendChild(container);
  
  const marginVal = 'max(220px, 14vw)';
  document.documentElement.style.marginRight = marginVal;
  document.body.style.marginRight = marginVal;
}

window.addEventListener('message', (event) => {
  if (event.data && event.data.action === 'closeSidebar') {
    removeSidebar();
  }
});

