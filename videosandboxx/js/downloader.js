/**
 * videoSandboxx - Custom Stream Downloader Module
 * Implements high-performance video and audio stream parsing using Fetch API & ReadableStream.
 * Custom content format identification via magic bytes analysis ensures 100% standalone reliability.
 */

(function() {
  const CustomDownloader = {
    /**
     * Downloads a stream using Fetch API and ReadableStream for precise chunk parsing and progress.
     * @param {string} url - Target stream proxy URL
     * @param {function} progressCb - Callback with progress percentage or status string
     * @param {function} successCb - Callback returning the parsed media Blob
     * @param {function} errorCb - Callback returning any Error encountered
     */
    async fetchWithReadableStream(url, progressCb, successCb, errorCb) {
      try {
        console.log(`[StreamParser] Requesting target stream: ${url}`);
        const response = await fetch(url);

        if (!response.ok) {
          throw new Error(`Failed to fetch source stream: HTTP ${response.status} ${response.statusText}`);
        }

        const contentTypeHeader = response.headers.get("Content-Type") || "";
        const contentLengthHeader = response.headers.get("Content-Length");
        const totalBytes = contentLengthHeader ? parseInt(contentLengthHeader, 10) : 0;

        console.log(`[StreamParser] Headers resolved - Content-Type: "${contentTypeHeader}", Content-Length: ${totalBytes} bytes`);

        if (!response.body) {
          throw new Error("The response body is empty or not streamable.");
        }

        const reader = response.body.getReader();
        const chunks = [];
        let receivedBytes = 0;

        // Read stream chunks sequentially
        while (true) {
          const { done, value } = await reader.read();

          if (done) {
            break;
          }

          chunks.push(value);
          receivedBytes += value.length;

          // Track download progress
          if (totalBytes > 0) {
            const percent = Math.round((receivedBytes / totalBytes) * 100);
            progressCb(percent);
          } else {
            // Indeterminate stream size
            const sizeInMB = (receivedBytes / (1024 * 1024)).toFixed(1);
            progressCb(`Reading (${sizeInMB} MB)`);
          }
        }

        console.log(`[StreamParser] Stream complete. Total bytes downloaded: ${receivedBytes}. Running signature analysis...`);

        // Combine all Uint8Array chunks into one single continuous flat array
        const mergedArray = new Uint8Array(receivedBytes);
        let offset = 0;
        for (const chunk of chunks) {
          mergedArray.set(chunk, offset);
          offset += chunk.length;
        }

        // Run signature/magic-bytes parsing logic to identify correct format and bypass API/header discrepancies
        const resolvedMimeType = this.detectMediaFormat(mergedArray, contentTypeHeader);
        console.log(`[StreamParser] Formats identified. Resolved MIME Type: "${resolvedMimeType}"`);

        // Construct high-fidelity Blob of identified format
        const mediaBlob = new Blob([mergedArray], { type: resolvedMimeType });
        successCb(mediaBlob);

      } catch (err) {
        console.error("[StreamParser] Custom stream downloader error:", err);
        errorCb(err);
      }
    },

    /**
     * Inspects magic bytes / signatures at the start of binary stream to match content format
     * @param {Uint8Array} buffer - The compiled binary array
     * @param {string} fallbackMime - Fallback MIME type from response header
     * @returns {string} Determined MIME type
     */
    detectMediaFormat(buffer, fallbackMime = "video/mp4") {
      if (!buffer || buffer.length < 8) {
        return fallbackMime || "video/mp4";
      }

      // Read first 12 bytes as hexadecimal for signature verification
      const hex = Array.from(buffer.slice(0, 12))
        .map(b => b.toString(16).padStart(2, "0").toUpperCase())
        .join(" ");

      console.log(`[StreamParser] Initial bytes signature (hex): ${hex}`);

      // Check EBML/WebM magic header (1A 45 DF A3)
      if (buffer[0] === 0x1A && buffer[1] === 0x45 && buffer[2] === 0xDF && buffer[3] === 0xA3) {
        return "video/webm";
      }

      // Check MP4 signature: ISO Media (ftyp) starting at byte 4
      // 'f' 't' 'y' 'p' are 0x66 0x74 0x79 0x70
      if (buffer[4] === 0x66 && buffer[5] === 0x74 && buffer[6] === 0x79 && buffer[7] === 0x70) {
        // We look further to see if it is a pure audio container (M4A)
        const subBrand = String.fromCharCode(buffer[8], buffer[9], buffer[10], buffer[11]);
        if (subBrand.includes("M4A") || subBrand.includes("m4a") || subBrand.includes("mp42")) {
          if (fallbackMime.includes("audio")) {
            return "audio/mp4";
          }
        }
        return "video/mp4";
      }

      // Check MP3 header: starts with 'ID3' (0x49 0x44 0x33) or standard frame sync (0xFF 0xFB or 0xFF 0xF3 or 0xFF 0xF2)
      if (buffer[0] === 0x49 && buffer[1] === 0x44 && buffer[2] === 0x33) {
        return "audio/mp3";
      }
      if (buffer[0] === 0xFF && (buffer[1] === 0xFB || buffer[1] === 0xF3 || buffer[1] === 0xF2)) {
        return "audio/mp3";
      }

      // Check AVI signature: RIFF (52 49 46 46) + AVI (41 56 49 20)
      if (buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46) {
        const typeStr = String.fromCharCode(buffer[8], buffer[9], buffer[10], buffer[11]);
        if (typeStr === "AVI ") {
          return "video/x-msvideo";
        }
      }

      // Check OGG containers (4F 47 47 53)
      if (buffer[0] === 0x4F && buffer[1] === 0x47 && buffer[2] === 0x47 && buffer[3] === 0x53) {
        return "audio/ogg";
      }

      // Check FLAC signature (66 4C 61 43) "fLaC"
      if (buffer[0] === 0x66 && buffer[1] === 0x4C && buffer[2] === 0x61 && buffer[3] === 0x43) {
        return "audio/flac";
      }

      // Check WAV signature: RIFF (52 49 46 46) + WAVE (57 41 56 45)
      if (buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46) {
        const typeStr = String.fromCharCode(buffer[8], buffer[9], buffer[10], buffer[11]);
        if (typeStr === "WAVE") {
          return "audio/wav";
        }
      }

      // Direct fallback matching standard types if headers are already appropriate
      if (fallbackMime && fallbackMime.length > 2 && !fallbackMime.includes("octet-stream")) {
        return fallbackMime;
      }

      return "video/mp4"; // Ultimate safe fallback
    }
  };

  // Expose as global module
  window.CustomDownloader = CustomDownloader;
})();
