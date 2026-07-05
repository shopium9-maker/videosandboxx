/**
 * videoSandboxx - Premium Video Downloader Frontend
 * app.js - Application Orchestrator
 */

// Inject custom responsive CSS Toast Notification styles dynamically
(function injectToastStyles() {
  const style = document.createElement('style');
  style.textContent = `
    .toast-container {
      position: fixed;
      top: 24px;
      right: 24px;
      z-index: 10000;
      display: flex;
      flex-direction: column;
      gap: 12px;
      max-width: 420px;
      width: calc(100% - 48px);
      pointer-events: none;
    }
    .toast-item {
      background: rgba(15, 23, 42, 0.95);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-left: 4px solid #ef4444; /* red default for error */
      border-radius: 12px;
      padding: 16px;
      box-shadow: 0 12px 30px -4px rgba(0, 0, 0, 0.6), 0 4px 12px -2px rgba(0, 0, 0, 0.4);
      display: flex;
      align-items: flex-start;
      gap: 12px;
      color: #fff;
      pointer-events: auto;
      transform: translateY(-20px);
      opacity: 0;
      transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .toast-item.toast-success {
      border-left-color: #10b981;
    }
    .toast-item.toast-info {
      border-left-color: #3b82f6;
    }
    .toast-item.toast-show {
      transform: translateY(0);
      opacity: 1;
    }
    .toast-item.toast-hide {
      transform: translateY(-20px) scale(0.95);
      opacity: 0;
    }
    .toast-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      padding: 6px;
      background: rgba(239, 68, 68, 0.12);
      border: 1px solid rgba(239, 68, 68, 0.2);
      color: #ef4444;
      flex-shrink: 0;
    }
    .toast-item.toast-success .toast-icon {
      background: rgba(16, 185, 129, 0.12);
      border: 1px solid rgba(16, 185, 129, 0.2);
      color: #10b981;
    }
    .toast-item.toast-info .toast-icon {
      background: rgba(59, 130, 246, 0.12);
      border: 1px solid rgba(59, 130, 246, 0.2);
      color: #3b82f6;
    }
    .toast-content {
      flex-grow: 1;
      min-width: 0;
    }
    .toast-title {
      font-weight: 700;
      font-size: 0.95rem;
      margin-bottom: 3px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .toast-desc {
      font-size: 0.85rem;
      color: #94a3b8;
      line-height: 1.4;
      word-wrap: break-word;
    }
    .toast-close {
      background: none;
      border: none;
      color: #64748b;
      cursor: pointer;
      padding: 2px;
      border-radius: 4px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: color 0.2s, background-color 0.2s;
    }
    .toast-close:hover {
      color: #fff;
      background-color: rgba(255, 255, 255, 0.05);
    }
  `;
  document.head.appendChild(style);
})();

// Custom Global Toast Manager
window.showToast = function(title, description, type = 'error') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast-item toast-${type}`;
  
  let iconName = 'alert-circle';
  if (type === 'success') {
    iconName = 'check-circle';
  } else if (type === 'info') {
    iconName = 'info';
  }

  toast.innerHTML = `
    <div class="toast-icon">
      <i data-lucide="${iconName}" style="width: 18px; height: 18px;"></i>
    </div>
    <div class="toast-content">
      <div class="toast-title">
        <span>${title}</span>
        <button class="toast-close" title="Dismiss">
          <i data-lucide="x" style="width: 14px; height: 14px;"></i>
        </button>
      </div>
      <div class="toast-desc">${description}</div>
    </div>
  `;

  container.appendChild(toast);
  
  // Re-run Lucide on the newly generated vector elements
  if (window.lucide) {
    window.lucide.createIcons();
  }

  // Trigger entrance animation frame
  requestAnimationFrame(() => {
    toast.classList.add('toast-show');
  });

  // Action to dismiss with elegant slide out transition
  const dismissToast = () => {
    if (toast.parentNode) {
      toast.classList.remove('toast-show');
      toast.classList.add('toast-hide');
      setTimeout(() => {
        if (toast.parentNode) {
          toast.remove();
        }
      }, 450);
    }
  };

  const closeBtn = toast.querySelector('.toast-close');
  if (closeBtn) {
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      dismissToast();
    });
  }

  // Auto-dismiss timeout (6 seconds)
  setTimeout(dismissToast, 6000);
};

// Global Fetch Interceptor to intercept errors, differentiate failures, and show high-fidelity Toasts
(function setupFetchInterceptor() {
  const originalFetch = window.fetch;
  window.fetch = async function(...args) {
    const requestUrl = args[0] ? args[0].toString() : '';
    
    try {
      const response = await originalFetch(...args);
      
      // We process responses that are unsuccessful for media extractors or stream download domains
      const isExtractorRequest = requestUrl.includes('wuk.sh') || 
                                 requestUrl.includes('velvet') || 
                                 requestUrl.includes('allorigins') || 
                                 requestUrl.includes('corsproxy');

      if (!response.ok && isExtractorRequest) {
        let isUnsupported = false;
        let errorDetail = `HTTP ${response.status}`;
        
        try {
          const clone = response.clone();
          const responseText = await clone.text();
          try {
            const parsed = JSON.parse(responseText);
            errorDetail = parsed.text || parsed.message || errorDetail;
          } catch (_) {
            errorDetail = responseText || errorDetail;
          }
        } catch (_) {}

        const errorTextLower = errorDetail.toLowerCase();
        if (
          errorTextLower.includes('unsupported') || 
          errorTextLower.includes('not supported') || 
          errorTextLower.includes('invalid') || 
          errorTextLower.includes('unknown') ||
          errorTextLower.includes('no service')
        ) {
          isUnsupported = true;
        }

        if (isUnsupported) {
          window.showToast(
            "Unsupported Media Link", 
            "The entered link is unsupported or private. Please provide a public link from YouTube, Instagram, TikTok, or other media platforms.", 
            "error"
          );
        } else {
          window.showToast(
            "Sandbox Connection Issue", 
            `The extraction gateway returned an error: "${errorDetail}". This usually means the server is experiencing high rate limits or regional locks.`, 
            "error"
          );
        }
      }

      // Sometimes extraction requests return 200 OK but carry detailed errors in the payload
      if (response.ok && isExtractorRequest) {
        try {
          const clone = response.clone();
          const jsonPayload = await clone.json();
          if (jsonPayload && jsonPayload.status === 'error') {
            const errorMsg = jsonPayload.text || '';
            const errorTextLower = errorMsg.toLowerCase();
            const isUnsupported = errorTextLower.includes('unsupported') || 
                                errorTextLower.includes('not supported') || 
                                errorTextLower.includes('invalid') ||
                                errorTextLower.includes('no service');
            
            if (isUnsupported) {
              window.showToast(
                "Unsupported Link", 
                `The link could not be analyzed: "${errorMsg}". Ensure you pasted a valid, public video URL.`, 
                "error"
              );
            } else {
              window.showToast(
                "Sandbox Extraction Failed", 
                `The extraction nodes failed to compile this stream: "${errorMsg}".`, 
                "error"
              );
            }
          }
        } catch (_) {}
      }
      
      return response;
    } catch (error) {
      // Catch real-time client-side network failures, timeouts, and offline states
      const errMessage = error.message || String(error);
      const isAbort = errMessage.toLowerCase().includes('abort') || errMessage.toLowerCase().includes('cancel');

      if (!isAbort) {
        if (!navigator.onLine) {
          window.showToast(
            "Offline Detected", 
            "You are currently offline. Please check your network connection and try again.", 
            "error"
          );
        } else if (requestUrl.includes('wuk.sh') || requestUrl.includes('velvet') || requestUrl.includes('allorigins') || requestUrl.includes('corsproxy')) {
          window.showToast(
            "Network Connection Failed", 
            "Failed to reach the video extraction servers. This may be due to browser CORS security blocks or temporary network offline status.", 
            "error"
          );
        } else {
          window.showToast(
            "Network Error", 
            `A network-level exception occurred: ${errMessage}`, 
            "error"
          );
        }
      }
      
      throw error; // Re-throw the promise rejection so that loading states are updated and the UI resets gracefully
    }
  };
})();

// Global Application State
window.App = {
  theme: 'dark',
  history: [],
  currentDownload: null,
  
  // Initialize App
  init() {
    this.loadTheme();
    this.loadHistory();
    
    // Initialize modules
    if (window.UIModule) window.UIModule.init();
    if (window.AnimationModule) window.AnimationModule.init();
    if (window.SearchModule) window.SearchModule.init();
    if (window.HistoryModule) window.HistoryModule.init();
    if (window.DownloadModule) window.DownloadModule.init();
    
    // Lucide Icons initialization
    if (window.lucide) {
      window.lucide.createIcons();
    }
  },

  // Save/Load theme from local storage
  loadTheme() {
    const savedTheme = localStorage.getItem('videoSandboxx_theme') || 'dark';
    this.theme = savedTheme;
    document.documentElement.setAttribute('data-theme', savedTheme);
  },

  setTheme(newTheme) {
    this.theme = newTheme;
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('videoSandboxx_theme', newTheme);
    
    // Trigger Lucide re-creation to fix potential styling adjustments
    if (window.lucide) {
      window.lucide.createIcons();
    }
  },

  // Load history from local storage
  loadHistory() {
    try {
      const savedHistory = localStorage.getItem('videoSandboxx_history');
      this.history = savedHistory ? JSON.parse(savedHistory) : [];
    } catch (e) {
      console.error("Failed to parse history", e);
      this.history = [];
    }
  },

  // Save history to local storage
  saveHistory() {
    localStorage.setItem('videoSandboxx_history', JSON.stringify(this.history));
  }
};

// Bootstrap application on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  window.App.init();
});

