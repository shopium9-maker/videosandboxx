/**
 * videoSandboxx - Premium Video Downloader Frontend
 * history.js - LocalStorage Search History Manager
 */

window.HistoryModule = {
  init() {
    this.renderHistory();
    this.setupHistorySearch();
  },

  // Save new video search payload to LocalStorage
  addVideo(video) {
    if (!window.App) window.App = { history: [] };
    if (!window.App.history) window.App.history = [];
    
    // Check if the link already exists in history. If so, remove old one to prevent duplicates and keep newest
    window.App.history = window.App.history.filter(item => item.url !== video.url);
    
    // Unshift to place on top of list
    window.App.history.unshift(video);
    
    // Limit to max 20 entries
    if (window.App.history.length > 20) {
      window.App.history.pop();
    }
    
    window.App.saveHistory();
    this.renderHistory();
  },

  // Render History elements onto the layout
  renderHistory(filterText = "") {
    const historyGrid = document.getElementById('history-cards-grid');
    if (!historyGrid) return; // Only execute if grid exists on current page (history.html)

    const historyList = window.App.history;
    
    // Filter history based on search query
    const filteredList = historyList.filter(item => 
      item.title.toLowerCase().includes(filterText.toLowerCase()) ||
      item.platform.toLowerCase().includes(filterText.toLowerCase())
    );

    if (filteredList.length === 0) {
      // Empty state rendering
      historyGrid.className = ""; // Reset grid class for empty container centering
      historyGrid.innerHTML = `
        <div class="empty-state glass animate-fade-in">
          <div class="empty-state-icon">
            <i data-lucide="history" style="width: 100%; height: 100%;"></i>
          </div>
          <h3 class="empty-state-title">No downloads found</h3>
          <p class="empty-state-desc">${filterText ? "No matches found for your search criteria. Try different terms." : "Your download history is currently empty. Start pasting links on the main page!"}</p>
          ${!filterText ? `<a href="/" class="btn-primary" style="text-decoration: none;">
            <i data-lucide="plus"></i>
            <span>Add New Link</span>
          </a>` : ''}
        </div>
      `;
      if (window.lucide) window.lucide.createIcons();
      return;
    }

    // Set layout back to cards grid
    historyGrid.className = "cards-grid";

    historyGrid.innerHTML = filteredList.map(video => `
      <div class="history-card glass glow-card-interactive" id="card-${video.id}">
        <div class="history-thumbnail-wrapper">
          <img class="history-thumbnail" src="${video.thumbnail}" alt="Thumbnail" referrerpolicy="no-referrer" />
          <div class="history-card-duration">${video.duration}</div>
        </div>
        <div class="history-content">
          <h4 class="history-title">${video.title}</h4>
          <a class="history-link-meta" href="${video.url}" target="_blank" title="${video.url}">${video.url}</a>
          <div class="history-details-meta">
            <span>Date: <strong>${video.date}</strong></span>
            <span class="history-badge">${video.platform}</span>
          </div>
          <div class="history-actions">
            <button class="btn-secondary" onclick="window.HistoryModule.downloadAgain('${encodeURIComponent(video.url)}')">
              <i data-lucide="refresh-cw" style="width: 16px; height: 16px;"></i>
              <span>Download Again</span>
            </button>
            <button class="btn-danger" onclick="window.HistoryModule.deleteRecord('${video.id}')" title="Delete from history">
              <i data-lucide="trash-2" style="width: 18px; height: 18px;"></i>
            </button>
          </div>
        </div>
      </div>
    `).join("");

    // Set hover effects
    if (window.AnimationModule && window.AnimationModule.setupCardHoverEffects) {
      window.AnimationModule.setupCardHoverEffects();
    }

    if (window.lucide) window.lucide.createIcons();
  },

  // Setup search filter bar event listener
  setupHistorySearch() {
    const searchInput = document.getElementById('history-search-input');
    if (!searchInput) return;

    searchInput.addEventListener('input', (e) => {
      this.renderHistory(e.target.value.trim());
    });
  },

  // Trigger download session for specific card
  downloadAgain(encodedUrl) {
    const decodedUrl = decodeURIComponent(encodedUrl);
    window.location.href = `/download?url=${encodeURIComponent(decodedUrl)}`;
  },

  // Delete individual record from history
  deleteRecord(id) {
    if (!window.App) return;
    
    const cardElement = document.getElementById(`card-${id}`);
    if (cardElement) {
      // Small fade-out scale animation on delete
      cardElement.animate([
        { transform: 'scale(1)', opacity: 1 },
        { transform: 'scale(0.9)', opacity: 0 }
      ], {
        duration: 300,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)'
      }).onfinish = () => {
        window.App.history = window.App.history.filter(item => item.id !== id);
        window.App.saveHistory();
        this.renderHistory(document.getElementById('history-search-input')?.value.trim() || "");
      };
    }
  },

  // Clears full history
  clearAllHistory() {
    if (confirm("Are you sure you want to clear your entire download history? This cannot be undone.")) {
      window.App.history = [];
      window.App.saveHistory();
      this.renderHistory();
    }
  }
};
