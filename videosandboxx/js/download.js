/**
 * videoSandboxx - Premium Video Downloader Frontend
 * download.js - Core Progress Engine & Real-time Downloader
 */

window.DownloadModule = {
  init() {
    this.setupEventListeners();
    this.checkForUrlParam();
  },

  setupEventListeners() {
    const searchForm = document.getElementById('search-form');
    if (searchForm) {
      searchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = document.getElementById('video-url');
        if (input && input.value.trim()) {
          this.startDownloadProcess(input.value.trim());
        }
      });
    }
  },

  // Check if download was initiated via URL parameter (?url=https://...)
  checkForUrlParam() {
    const params = new URLSearchParams(window.location.search);
    const urlParam = params.get('url');
    if (urlParam) {
      const input = document.getElementById('video-url');
      if (input) {
        input.value = decodeURIComponent(urlParam);
      }
      this.startDownloadProcess(decodeURIComponent(urlParam));
    }
  },

  getApiBase() {
    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
      return window.location.origin;
    }
    return 'http://127.0.0.1:3000';
  },

  // Start Downloading Progress & Live Extraction Engine
  async startDownloadProcess(url) {
    if (!window.SearchModule.validateUrl(url)) {
      if (window.showToast) {
        window.showToast(
          "Invalid Link Format", 
          "Please enter a valid video or media link (supports YouTube, TikTok, Instagram, Twitter/X, Vimeo, etc.).", 
          "info"
        );
      } else {
        alert("Please enter a valid video link! (Supports YouTube, TikTok, Instagram, Twitter/X, Vimeo, etc.)");
        return;
      }
    }

    const container = document.getElementById('download-area-container');
    if (!container) return;

    // Reset container and insert circular loader layout
    container.innerHTML = `
      <div class="download-loader-container glass animate-fade-in-up" style="display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 40px; border-radius: 24px;">
        <div class="circular-progress-wrapper" style="position: relative; width: 120px; height: 120px; margin-bottom: 24px;">
          <svg class="circular-svg" viewBox="0 0 100 100" style="width: 100%; height: 100%; transform: rotate(-90deg);">
            <defs>
              <linearGradient id="cyan-purple-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#00d2ff" />
                <stop offset="100%" stop-color="#9d50bb" />
              </linearGradient>
            </defs>
            <circle class="circle-bg" cx="50" cy="50" r="45" style="fill: none; stroke: rgba(255, 255, 255, 0.05); stroke-width: 6;" />
            <circle id="progress-circle" class="circle-progress" cx="50" cy="50" r="45" style="fill: none; stroke: url(#cyan-purple-gradient); stroke-width: 6; stroke-linecap: round; transition: stroke-dashoffset 0.1s ease-out;" />
          </svg>
          <div id="progress-percent" class="loader-percentage" style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); font-size: 1.5rem; font-weight: 700; color: #fff;">0%</div>
        </div>
        <div id="loader-status" class="loader-status-msg" style="font-size: 1.15rem; font-weight: 600; color: #fff; margin-bottom: 8px; text-align: center;">Establishing Secure Sandbox Connection...</div>
        <div id="loader-meta" class="loader-speed" style="font-size: 0.85rem; font-family: var(--font-mono); color: var(--accent-blue); text-align: center;">Connecting to client gateway...</div>
      </div>
    `;

    const circle = document.getElementById('progress-circle');
    const percentText = document.getElementById('progress-percent');
    const statusText = document.getElementById('loader-status');
    const metaText = document.getElementById('loader-meta');
    
    // Circumference of r=45 is ~282.7
    const circumference = 2 * Math.PI * 45;
    if (circle) {
      circle.style.strokeDasharray = circumference;
      circle.style.strokeDashoffset = circumference;
    }

    // Interactive progress reporting
    let progress = 0;
    const updateProgress = (target, status, metaMsg) => {
      progress = target;
      if (circle) {
        const offset = circumference - (progress / 100) * circumference;
        circle.style.strokeDashoffset = offset;
      }
      if (percentText) percentText.innerText = `${progress}%`;
      if (statusText && status) statusText.innerText = status;
      if (metaText && metaMsg) metaText.innerText = metaMsg;
    };

    updateProgress(15, "Connecting to Public API Nodes...", "Initializing peer handshake...");

    try {
      // Step 1: Start extractor API / Proxy Analysis
      updateProgress(35, "Securing extractor handshakes...", "Tuning gateway streams...");
      
      const extractionResult = await this.extractMediaSource(url);
      
      updateProgress(75, "Compiling profile qualities...", "Muxing video format variables...");
      
      // Step 2: Build high quality metadata details
      const videoData = this.buildVideoMetaData(url, extractionResult);

      updateProgress(90, "Creating offline playback sandbox...", "Finalizing secure package parameters...");
      
      // Let it linger slightly for ultimate premium aesthetic flow
      setTimeout(() => {
        updateProgress(100, "Sandbox package prepared!", "Secure manifest compiled.");
        setTimeout(() => {
          this.showSuccessAnimation(container, videoData);
        }, 500);
      }, 600);

    } catch (error) {
      console.error("Downloader extraction failure:", error);
      updateProgress(100, "Extraction failed.", "Initiating manual fallback mode...");
      
      setTimeout(() => {
        this.renderFallbackInterface(container, url, error.message);
      }, 1000);
    }
  },

  // Extracts media metadata securely from our own local server-side extraction engine
  async extractMediaSource(url) {
    const cleanUrl = url.trim();
    const platformInfo = window.SearchModule.parseUrl(cleanUrl);

    try {
      console.log("Extracting media parameters via our secure, self-hosted system...");
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000); // 12s timeout for extraction

      const response = await fetch(`${this.getApiBase()}/api/proxy-extract`, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          url: cleanUrl,
          videoQuality: "720",
          downloadMode: "auto"
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        const contentType = response.headers.get("content-type") || "";
        if (!contentType.includes("application/json")) {
          const text = await response.text();
          if (text.trim().startsWith("<")) {
            throw new Error("Our media engine returned an HTML response instead of valid JSON. This usually indicates a routing bypass or server reboot.");
          } else {
            throw new Error(`Our media engine returned unexpected format: ${text.substring(0, 100)}`);
          }
        }

        let resJson;
        try {
          resJson = await response.json();
        } catch (jsonErr) {
          throw new Error("Unable to parse the extraction parameters response as JSON.");
        }

          if (resJson && resJson.status !== 'error') {
          console.log("Our local media engine successfully compiled stream parameters!");
          return {
            source: 'extractor',
            raw: resJson,
            platform: resJson.platform || platformInfo.platform,
            endpoint: '/api/proxy-extract'
          };
        } else if (resJson && resJson.status === 'error') {
          throw new Error(resJson.text || "Our media engine reported a formats extraction error.");
        }
      } else {
        let errJson = {};
        const contentType = response.headers.get("content-type") || "";
        if (contentType.includes("application/json")) {
          try {
            errJson = await response.json();
          } catch (_) {}
        } else {
          try {
            const text = await response.text();
            if (text.trim().startsWith("<")) {
              throw new Error(`The local media engine is currently booting up or temporarily overloaded (HTTP ${response.status}). Please wait a few seconds and try again.`);
            }
          } catch (e) {
            if (e.message && e.message.includes("booting up")) {
              throw e;
            }
          }
        }
        throw new Error(errJson.text || `The server is currently resolving streaming options (HTTP ${response.status}). Please check your connection or link and retry.`);
      }
    } catch (err) {
      console.error("Local secure extraction failed:", err);
      throw new Error(err.message || "Failed to establish stream handshake. Check link or try again.");
    }
  },

  // Generates real metadata item
  buildVideoMetaData(url, extraction) {
    let title = "Streaming Media File";
    let duration = "02:15";
    let thumbnail = "https://images.unsplash.com/photo-1508739773434-c26b3d09e071?auto=format&fit=crop&w=600&q=80";
    let directStreamUrl = null;
    let picker = null;

    if (extraction.source === 'extractor') {
      const raw = extraction.raw;
      directStreamUrl = raw.url;

      // If server returned an already-proxied path (e.g. "/api/proxy-stream?url=..."),
      // try to extract and decode the inner URL so the client doesn't double-wrap it.
      try {
        if (directStreamUrl && (directStreamUrl.startsWith('/api/proxy-stream') || directStreamUrl.includes('/api/proxy-stream'))) {
          const parsed = new URL(window.location.origin + directStreamUrl);
          let inner = parsed.searchParams.get('url');
          if (inner) {
            for (let i = 0; i < 5; i++) {
              try {
                const dec = decodeURIComponent(inner);
                if (dec === inner) break;
                inner = dec;
              } catch (_) { break; }
            }
            if (inner && inner.startsWith('http')) {
              directStreamUrl = inner;
            }
          }
        }
      } catch (e) {
        console.warn('Failed to unwrap proxied directStreamUrl on client:', e);
      }
      picker = raw.picker || null;

      // Extract title from filename returned by extractor
      if (raw.filename) {
        // Remove file extension and replace separators with spaces
        title = raw.filename
          .replace(/\.[^/.]+$/, "")
          .replace(/[_\-]/g, " ")
          .replace(/\b\w/g, c => c.toUpperCase());
      } else {
        title = `Compiled ${extraction.platform} Package`;
      }

      if (raw.duration) {
        duration = raw.duration;
      }
      if (raw.thumbnail) {
        thumbnail = raw.thumbnail;
      }
    } else if (extraction.source === 'instagram_scrape') {
      const raw = extraction.raw;
      directStreamUrl = raw.videoUrl;
      title = raw.title;
      duration = raw.duration;
      thumbnail = raw.thumbnail;
    }

    // Set beautiful default Unsplash thumbnail based on platform if none returned
    if (!thumbnail || thumbnail.includes('unsplash.com')) {
      if (extraction.platform === 'YouTube') {
        thumbnail = "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=600&q=80";
      } else if (extraction.platform === 'Instagram') {
        thumbnail = "https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?auto=format&fit=crop&w=600&q=80";
      } else if (extraction.platform === 'TikTok') {
        thumbnail = "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80";
      }
    }

    // Truncate title
    if (title.length > 70) {
      title = title.substring(0, 67) + "...";
    }

    // Dynamic sizes representation
    const sizes = {
      "1080P": "24.2 MB",
      "720P": "12.8 MB",
      "480P": "9.1 MB",
      "340P": "6.8 MB",
      "240P": "3.9 MB",
      "144P": "2.4 MB",
      "MP3": "3.2 MB"
    };

    return {
      id: "vid_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
      title: title,
      duration: duration,
      platform: extraction.platform || "Platform Media",
      url: url,
      sizes: sizes,
      thumbnail: thumbnail,
      directStreamUrl: directStreamUrl,
      picker: picker,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    };
  },

  // Show a premium green check circle pop-in before rendering details
  showSuccessAnimation(container, videoData) {
    container.innerHTML = `
      <div class="success-graphic-container glass" style="text-align: center; padding: 40px; border-radius: 24px;">
        <div class="success-circle-check" style="width: 64px; height: 64px; border-radius: 50%; background: rgba(16, 185, 129, 0.1); border: 2px solid #10b981; color: #10b981; display: inline-flex; align-items: center; justify-content: center; font-size: 2rem; margin-bottom: 16px; animation: scale-in 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);">
          <i data-lucide="check"></i>
        </div>
        <div class="loader-status-msg" style="font-size: 1.25rem; font-weight: 600; color: #fff; margin-bottom: 8px;">Compile Handshake Succeeded</div>
        <p style="color: var(--text-secondary); font-size: 0.9rem;">Video assets isolated within secure sandbox memory.</p>
      </div>
    `;
    if (window.lucide) window.lucide.createIcons();

    // Add video to local storage history as soon as the download is successfully prepared
    if (window.HistoryModule) {
      try {
        window.HistoryModule.addVideo(videoData);
      } catch (e) {
        console.warn('HistoryModule.addVideo failed', e);
      }
    }

    setTimeout(() => {
      this.renderVideoDetails(container, videoData);
    }, 1200);
  },

  // Renders the fully functional Preview Card & Quality profile options
  renderVideoDetails(container, video) {
    container.innerHTML = `
      <div class="download-preview-section animate-fade-in" style="display: flex; flex-direction: column; gap: 40px;">
        <!-- Preview Card -->
        <div class="preview-card glass glow-card-interactive" style="display: flex; gap: 24px; padding: 24px; border-radius: 24px; align-items: center; background: var(--card-bg); border: 1px solid var(--card-border);">
          <div class="preview-thumbnail-container" style="position: relative; width: 180px; height: 110px; border-radius: 16px; overflow: hidden; flex-shrink: 0; border: 1px solid rgba(255, 255, 255, 0.05);">
            <img class="preview-thumbnail" src="${video.thumbnail}" alt="Video Thumbnail" referrerpolicy="no-referrer" style="width: 100%; height: 100%; object-fit: cover;" />
          </div>
            <div class="preview-details" style="flex-grow: 1; min-width: 0;">
              <h2 class="preview-title" style="font-size: 1.35rem; font-weight: 700; color: #fff; line-height: 1.4; margin-bottom: 8px; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;">${video.title}</h2>
              <div class="preview-metadata" style="display: flex; gap: 16px; font-size: 0.85rem; color: var(--text-secondary);">
                <div class="meta-item" style="display: flex; align-items: center; gap: 6px;">
                  <i data-lucide="video" style="width: 14px; height: 14px; color: var(--accent-blue);"></i>
                  <span>Platform: <strong>${video.platform}</strong></span>
                </div>
                <div class="meta-item" style="display: flex; align-items: center; gap: 6px;">
                  <i data-lucide="link-2" style="width: 14px; height: 14px; color: var(--accent-purple);"></i>
                  <span style="max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                    Link: <a href="${video.url}" target="_blank" style="color: var(--accent-blue); text-decoration: none;">${video.url}</a>
                  </span>
                </div>
              </div>
            </div>
            <div class="preview-status status-completed" style="display: flex; align-items: center; gap: 8px;">
              <div class="status-pulse"></div>
              <span class="text-xs font-mono text-emerald-400 uppercase tracking-widest" style="color: #10b981; font-weight: 600; font-size: 0.75rem;">Secured • Stream compiled successfully</span>
            </div>
          </div>
        </div>

        <div>
          <h3 class="section-title" style="font-size: 1.8rem; text-align: left; margin-bottom: 8px;">Select Video Quality</h3>
          <p class="section-subtitle" style="text-align: left; margin-bottom: 24px; font-size: 0.95rem; color: var(--text-secondary);">Your sandbox stream is compiled and ready for client-side download.</p>
        </div>

        <!-- Quality Grid -->
        <div class="quality-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 24px;">
          ${[
            { label: '1080P', title: 'Full HD • 1920x1080', quality: '1080', size: video.sizes['1080P'] },
            { label: '720P', title: 'HD • 1280x720', quality: '720', size: video.sizes['720P'] },
            { label: '480P', title: 'Advanced • 854x480', quality: '480', size: video.sizes['480P'] },
            { label: '340P', title: 'Compact • 640x340', quality: '340', size: video.sizes['340P'] },
            { label: '240P', title: 'Low • 426x240', quality: '240', size: video.sizes['240P'] },
            { label: '144P', title: 'Mini • 256x144', quality: '144', size: video.sizes['144P'] }
          ].map(item => `
            <div class="quality-card glass glow-card-interactive" style="display: flex; flex-direction: column; padding: 24px; border-radius: 20px; border: 1px solid var(--card-border); background: var(--card-bg);">
              <div class="quality-resolution" style="font-size: 1.15rem; font-weight: 600; color: #fff; margin-bottom: 4px;">${item.title}</div>
              <div class="quality-size" style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 24px; font-family: var(--font-mono);">${item.size}</div>
              <button class="quality-download-btn btn-primary" onclick="window.DownloadModule.executeBlobDownload(this, '${video.directStreamUrl || video.url}${ (video.directStreamUrl || '').includes('?') ? '&' : '?' }quality=${item.quality}', '${video.title}', '${item.label}')" style="width: 100%; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 12px; border-radius: 12px; font-weight: 700; cursor: pointer; transition: var(--transition-smooth); background: linear-gradient(135deg, var(--accent-blue) 0%, var(--accent-purple) 100%); border: none; color: #fff;">
                <i data-lucide="download" style="width: 16px; height: 16px;"></i>
                <span>Download ${item.label}</span>
              </button>
            </div>
          `).join('')}
          <div class="quality-card glass glow-card-interactive" style="display: flex; flex-direction: column; padding: 24px; border-radius: 20px; border: 1px solid var(--card-border); background: var(--card-bg);">
            <div class="quality-resolution" style="font-size: 1.15rem; font-weight: 600; color: #fff; margin-bottom: 4px;">Audio • MP3</div>
            <div class="quality-size" style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 24px; font-family: var(--font-mono);">${video.sizes['MP3']}</div>
            <button class="quality-download-btn btn-primary" onclick="window.DownloadModule.executeBlobDownload(this, '${video.directStreamUrl || video.url}${ (video.directStreamUrl || '').includes('?') ? '&' : '?' }quality=audio', '${video.title}', 'MP3')" style="width: 100%; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 12px; border-radius: 12px; font-weight: 700; cursor: pointer; transition: var(--transition-smooth); background: linear-gradient(135deg, var(--accent-blue) 0%, var(--accent-purple) 100%); border: none; color: #fff;">
              <i data-lucide="music" style="width: 16px; height: 16px;"></i>
              <span>Download MP3</span>
            </button>
          </div>
        </div>

        <!-- Carousel / Picker slides slideshow support if provided by extractor -->
        ${video.picker && video.picker.length > 0 ? `
          <div style="margin-top: 24px; padding: 24px; border-radius: 20px; background: rgba(255, 255, 255, 0.02); border: 1px solid var(--card-border);">
            <h4 style="font-size: 1.15rem; font-weight: 600; color: #fff; margin-bottom: 16px;">Slide Slideshow Images Detected (${video.picker.length})</h4>
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 16px;">
              ${video.picker.map((item, idx) => `
                <div style="display: flex; flex-direction: column; gap: 8px;">
                  <img src="${item.thumb || item.url}" style="width: 100%; height: 90px; object-fit: cover; border-radius: 8px; border: 1px solid rgba(255,255,255,0.05);" referrerpolicy="no-referrer" />
                  <a href="${item.url}" target="_blank" download="slide_${idx+1}.jpg" class="quality-download-btn btn-primary" style="display: inline-flex; align-items: center; justify-content: center; font-size: 0.75rem; padding: 6px; border-radius: 6px; text-decoration: none; text-align: center; gap: 4px; font-weight: 600; background: rgba(255, 255, 255, 0.05); color: #fff; border: 1px solid rgba(255,255,255,0.1);">
                    <i data-lucide="image" style="width: 12px; height: 12px;"></i>
                    <span>Image ${idx+1}</span>
                  </a>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    `;

    // Create Hover effects listeners on the newly rendered components
    if (window.AnimationModule && window.AnimationModule.setupCardHoverEffects) {
      window.AnimationModule.setupCardHoverEffects();
    }

    if (window.lucide) window.lucide.createIcons();
  },

  // Start a direct same-origin download immediately on the first click.
  async executeBlobDownload(buttonElement, targetStreamUrl, videoTitle, qualityProfile) {
    if (buttonElement.disabled) return;

    const originalTextEl = buttonElement.querySelector('span');
    const originalText = originalTextEl ? originalTextEl.innerText : '';
    const originalIconEl = buttonElement.querySelector('i');
    const originalIconHtml = originalIconEl ? originalIconEl.outerHTML : '';

    buttonElement.disabled = true;
    buttonElement.style.opacity = '0.85';
    if (originalTextEl) originalTextEl.innerText = "Starting download...";
    if (originalIconEl) {
      originalIconEl.outerHTML = `<i data-lucide="loader-2" class="animate-spin-slow" style="width: 16px; height: 16px;"></i>`;
    } else {
      buttonElement.insertAdjacentHTML('afterbegin', `<i data-lucide="loader-2" class="animate-spin-slow" style="width: 16px; height: 16px;"></i>`);
    }
    if (window.lucide) window.lucide.createIcons();

    const cleanTitle = videoTitle.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    const extension = qualityProfile === 'Audio' || qualityProfile === 'MP3' ? 'm4a' : 'mp4';
    const filename = qualityProfile === 'Audio' || qualityProfile === 'MP3'
      ? `videoSandboxx_${cleanTitle}.m4a`
      : `videoSandboxx_${cleanTitle}_${qualityProfile}.${extension}`;
    const qualityValue = qualityProfile === 'Audio' || qualityProfile === 'MP3'
      ? 'audio'
      : `${qualityProfile}`.replace(/P$/i, '');

    const apiBase = this.getApiBase();
    let normalizedTargetUrl = targetStreamUrl;
    try {
      const parsedUrl = new URL(targetStreamUrl, window.location.origin);
      parsedUrl.searchParams.delete('quality');
      normalizedTargetUrl = parsedUrl.toString();
    } catch (_) {}

    const isAlreadyProxy = normalizedTargetUrl.startsWith('/api/') || normalizedTargetUrl.startsWith(window.location.origin + '/api/');
    const proxyStreamUrl = isAlreadyProxy
      ? (normalizedTargetUrl.startsWith('/') ? `${apiBase}${normalizedTargetUrl}` : normalizedTargetUrl)
      : `${apiBase}/api/proxy-stream?url=${encodeURIComponent(normalizedTargetUrl)}&quality=${encodeURIComponent(qualityValue)}&filename=${encodeURIComponent(filename)}`;

    try {
      const downloadLink = document.createElement('a');
      downloadLink.href = proxyStreamUrl;
      downloadLink.target = '_blank';
      downloadLink.rel = 'noopener';
      downloadLink.download = filename;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);

      buttonElement.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)';
      if (originalTextEl) originalTextEl.innerText = "Download started";
      const currentIconEl = buttonElement.querySelector('i');
      if (currentIconEl) currentIconEl.outerHTML = `<i data-lucide="check-circle" style="width: 16px; height: 16px;"></i>`;
      if (window.lucide) window.lucide.createIcons();

      setTimeout(() => {
        buttonElement.disabled = false;
        buttonElement.style.opacity = '1';
        buttonElement.style.background = '';
        if (originalTextEl) originalTextEl.innerText = originalText;
        if (originalIconHtml) {
          const curIcon = buttonElement.querySelector('i');
          if (curIcon) curIcon.outerHTML = originalIconHtml;
          else buttonElement.insertAdjacentHTML('afterbegin', originalIconHtml);
        }
        if (window.lucide) window.lucide.createIcons();
      }, 2200);
    } catch (error) {
      console.error('Direct download trigger failed:', error);
      this.triggerNativeDownloadFallback(buttonElement, proxyStreamUrl, filename, originalText, originalIconHtml);
    }
  },

  // Direct XML HTTP Request implementation for robust download progress monitoring
  fetchBlobXmlHttpRequest(url, progressCb, successCb, errorCb) {
    try {
      const xhr = new XMLHttpRequest();
      xhr.open('GET', url, true);
      xhr.responseType = 'blob';

      xhr.onprogress = (event) => {
        if (event.lengthComputable) {
          const percent = Math.round((event.loaded / event.total) * 100);
          progressCb(percent);
        } else {
          // If content length is not computable, simulate progressive progress
          progressCb("Stream");
        }
      };

      xhr.onload = function() {
        if (this.status === 200 || this.status === 206) {
          successCb(this.response);
        } else {
          errorCb(new Error(`HTTP Response status ${this.status}`));
        }
      };

      xhr.onerror = () => {
        errorCb(new Error("Network or CORS restriction blocked direct connection."));
      };

      xhr.send();
    } catch (e) {
      errorCb(e);
    }
  },

  // Fallback direct browser popup navigation if browser blocks Blob fetch due to CORS
  triggerNativeDownloadFallback(buttonElement, targetUrl, filename, originalText, originalIconHtml) {
    // Show a beautiful helpful message card to guide the user on iOS and mobile browsers
    buttonElement.style.background = 'linear-gradient(135deg, var(--accent-blue) 0%, var(--accent-cyan) 100%)';
    buttonElement.querySelector('span').innerText = "Streaming Asset";
    buttonElement.querySelector('i').outerHTML = `<i data-lucide="external-link" style="width: 16px; height: 16px;"></i>`;
    if (window.lucide) window.lucide.createIcons();

    // Trigger instant navigation block download
    const dynamicLink = document.createElement('a');
    dynamicLink.href = targetUrl;
    dynamicLink.target = '_blank';
    dynamicLink.download = filename;
    document.body.appendChild(dynamicLink);
    dynamicLink.click();
    document.body.removeChild(dynamicLink);

    // Build user guide notice inside preview container so mobile users understand how to save the stream directly
    const previewContainer = document.getElementById('download-area-container');
    if (previewContainer) {
      const existingAlert = document.getElementById('download-helper-alert');
      if (!existingAlert) {
        const helperDiv = document.createElement('div');
        helperDiv.id = 'download-helper-alert';
        helperDiv.className = 'glass animate-fade-in-up';
        helperDiv.style.cssText = "margin-top: 24px; padding: 20px; border-radius: 16px; border: 1px solid rgba(0, 210, 255, 0.2); background: rgba(0, 210, 255, 0.05); color: #fff; text-align: left;";
        helperDiv.innerHTML = `
          <div style="display: flex; gap: 16px; align-items: flex-start;">
            <div style="background: rgba(0, 210, 255, 0.1); color: var(--accent-blue); padding: 8px; border-radius: 50%; display: flex;">
              <i data-lucide="info" style="width: 20px; height: 20px;"></i>
            </div>
            <div>
              <h4 style="font-weight: 700; font-size: 0.95rem; margin-bottom: 4px; color: #fff;">Mobile & iOS Download Helper</h4>
              <p style="font-size: 0.85rem; color: var(--text-secondary); line-height: 1.6; margin-bottom: 8px;">
                If your device opens the stream directly in an integrated player instead of starting the download:
              </p>
              <ul style="font-size: 0.82rem; color: var(--text-secondary); line-height: 1.6; padding-left: 16px; list-style-type: disc;">
                <li><strong>iOS / Safari:</strong> Click the Share icon (at the bottom) and select <strong>"Save to Files"</strong> or <strong>"Add to Photos"</strong>.</li>
                <li><strong>Android / Chrome:</strong> Tap the <strong>three vertical dots</strong> on the media player and choose <strong>"Download"</strong>.</li>
                <li><strong>Desktop:</strong> Right-click the video and choose <strong>"Save Video As..."</strong>.</li>
              </ul>
            </div>
          </div>
        `;
        previewContainer.appendChild(helperDiv);
        if (window.lucide) window.lucide.createIcons();
      }
    }

    setTimeout(() => {
      buttonElement.disabled = false;
      buttonElement.style.opacity = '1';
      buttonElement.style.background = '';
      buttonElement.querySelector('span').innerText = originalText;
      buttonElement.querySelector('i').outerHTML = originalIconHtml;
      if (window.lucide) window.lucide.createIcons();
    }, 4000);
  },

  // Render a clean fallback screen displaying the actual extraction error
  renderFallbackInterface(container, inputUrl, errorMessage) {
    container.innerHTML = `
      <div class="glass animate-fade-in" style="padding: 40px; border-radius: 24px; border: 1px solid rgba(239, 68, 68, 0.2); background: rgba(239, 68, 68, 0.03); text-align: center; display: flex; flex-direction: column; align-items: center; gap: 20px; max-width: 650px; margin: 0 auto;">
        <div style="width: 56px; height: 56px; border-radius: 50%; background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.3); color: #ef4444; display: flex; align-items: center; justify-content: center; font-size: 1.5rem;">
          <i data-lucide="alert-circle" style="width: 28px; height: 28px;"></i>
        </div>
        <div>
          <h3 style="font-size: 1.4rem; font-weight: 700; color: #fff; margin-bottom: 8px;">Media Extraction Error</h3>
          <p style="font-size: 0.95rem; color: var(--text-secondary); max-width: 500px; margin: 0 auto; line-height: 1.6;">
            We encountered a real-time extraction problem: <strong style="color: #f87171; font-weight: 600;">${errorMessage}</strong>
          </p>
          <p style="font-size: 0.85rem; color: var(--text-muted); margin-top: 12px; line-height: 1.6;">
            This typically happens when the stream endpoint is private, region-locked, or undergoing rate limits. Please double-check your link or try again.
          </p>
        </div>

        <div style="display: flex; gap: 16px; margin-top: 8px;">
          <button onclick="window.DownloadModule.startDownloadProcess('${inputUrl}')" class="search-btn" style="display: inline-flex; align-items: center; gap: 8px; font-weight: 700; background: linear-gradient(135deg, var(--accent-blue) 0%, var(--accent-purple) 100%); padding: 12px 28px; border-radius: 12px; color: #fff; border: none; cursor: pointer; transition: transform 0.2s;">
            <i data-lucide="refresh-cw" style="width: 16px; height: 16px;"></i>
            <span>Retry Extraction</span>
          </button>
        </div>
      </div>
    `;
    if (window.lucide) window.lucide.createIcons();
  }
};
