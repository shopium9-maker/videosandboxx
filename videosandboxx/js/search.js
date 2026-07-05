/**
 * videoSandboxx - Premium Video Downloader Frontend
 * search.js - URL Validation, Regex Parsing & Routing Engine
 */

window.SearchModule = {
  init() {
    this.setupSubmitRouter();
  },

  // Setup form submission router
  setupSubmitRouter() {
    const searchForm = document.getElementById('search-form');
    if (!searchForm) return;

    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('video-url');
      if (!input) return;

      const urlValue = input.value.trim();
      if (!urlValue) return;

      if (!this.validateUrl(urlValue)) {
        alert("Invalid URL format! Please enter a valid video link from YouTube, TikTok, Vimeo, Instagram, etc.");
        return;
      }

      // If we are on the Home or informational page, route to the download page with a query parameter
      const path = window.location.pathname;
      const page = path.split("/").pop();

      if (page === "" || page === "index.html" || page === "about" || page === "history" || page === "privacy" || page === "terms" || page === "download") {
        window.location.href = `/download?url=${encodeURIComponent(urlValue)}`;
      } else {
        // If we are already on the download page, DownloadModule is handling this form dynamically.
      }
    });
  },

  // Regex validations for premium platforms
  validateUrl(url) {
    if (!url) return false;
    
    // Simple robust URI validator pattern
    const uriPattern = /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?(\?.*)?$/i;
    if (!uriPattern.test(url)) return false;

    // Check if it belongs to supported domains
    const lowercaseUrl = url.toLowerCase();
    const matchesSupported = [
      'youtube.com', 'youtu.be', 'vimeo.com', 'tiktok.com', 
      'instagram.com', 'twitter.com', 'x.com', 'facebook.com', 'fb.watch'
    ].some(domain => lowercaseUrl.includes(domain));

    return matchesSupported;
  },

  // Identifies which platform is being downloaded
  parseUrl(url) {
    if (!url) return { isValid: false, platform: "Unknown" };

    const lowercaseUrl = url.toLowerCase();

    if (lowercaseUrl.includes('youtube.com') || lowercaseUrl.includes('youtu.be')) {
      return { isValid: true, platform: "YouTube" };
    }
    if (lowercaseUrl.includes('vimeo.com')) {
      return { isValid: true, platform: "Vimeo" };
    }
    if (lowercaseUrl.includes('tiktok.com')) {
      return { isValid: true, platform: "TikTok" };
    }
    if (lowercaseUrl.includes('instagram.com')) {
      return { isValid: true, platform: "Instagram" };
    }
    if (lowercaseUrl.includes('twitter.com') || lowercaseUrl.includes('x.com')) {
      return { isValid: true, platform: "Twitter/X" };
    }
    if (lowercaseUrl.includes('facebook.com') || lowercaseUrl.includes('fb.watch')) {
      return { isValid: true, platform: "Facebook" };
    }

    return { isValid: true, platform: "Video Stream" };
  }
};
