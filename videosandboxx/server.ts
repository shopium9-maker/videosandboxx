import express from "express";
import path from "path";
import { existsSync } from "fs";
import { Readable } from "stream";
import { execFile } from "child_process";

const app = express();
const PORT = 3000;

app.use(express.json());
app.use((req, res, next) => {
  if (req.path.startsWith("/api/")) {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    res.header("Access-Control-Allow-Headers", "Content-Type, Accept");
  }
  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }
  next();
});

// Helper function to execute local yt-dlp binary with arguments
function runYtDlp(args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    const winBinary = path.join(process.cwd(), process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp');
    const posixBinary = path.join(process.cwd(), 'yt-dlp');
    let binaryToUse = 'yt-dlp';
    if (existsSync(winBinary)) binaryToUse = winBinary;
    else if (existsSync(posixBinary)) binaryToUse = posixBinary;

    execFile(binaryToUse, args, { maxBuffer: 20 * 1024 * 1024, timeout: 15000 }, (error: Error | null, stdout: string, stderr: string) => {
      if (error) {
        console.error(`[yt-dlp error] binary=${binaryToUse} message:`, error.message);
        if (stderr) console.error(`[yt-dlp stderr]:`, stderr);
        if ((error as any).code === 'ENOENT') {
          reject(new Error(`yt-dlp binary not found at ${binaryToUse} and no system 'yt-dlp' in PATH. Please install yt-dlp or place a binary at project root.`));
        } else {
          reject(error);
        }
      } else {
        resolve(stdout.trim());
      }
    });
  });
}

// Fetch minimal oEmbed metadata for YouTube when local extraction fails
async function fetchOembedMetadata(targetUrl: string): Promise<{ title: string; thumbnail: string; author: string } | null> {
  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(targetUrl)}&format=json`;
    console.log(`[OEmbed] Fetching public video metadata: ${oembedUrl}`);
    const res = await fetch(oembedUrl);
    if (!res.ok) return null;
    const data: any = await res.json();
    return {
      title: data.title || "Streaming Media",
      thumbnail: data.thumbnail || "",
      author: data.author_name || ""
    };
  } catch (e) {
    return null;
  }
}

// Extract media metadata locally on our server using yt-dlp
app.post("/api/proxy-extract", async (req: express.Request, res: express.Response) => {
  const { url, videoQuality, downloadMode } = req.body;
  if (!url) {
    return res.status(400).json({ status: "error", text: "Missing target URL parameter." });
  }

  // Identify platform for UI hints
  let platform = "Platform Media";
  try {
    const parsedUrl = new URL(url);
    const domain = parsedUrl.hostname.toLowerCase();
    if (domain.includes("youtube.com") || domain.includes("youtu.be")) platform = "YouTube";
    else if (domain.includes("tiktok.com")) platform = "TikTok";
    else if (domain.includes("instagram.com")) platform = "Instagram";
    else if (domain.includes("twitter.com") || domain.includes("x.com")) platform = "Twitter";
    else if (domain.includes("vimeo.com")) platform = "Vimeo";
  } catch (_) {}

  try {
    console.log(`[LocalExtractor] Initiating local yt-dlp metadata extraction for: ${url}`);
    const stdout = await runYtDlp([
      "--js-runtimes", "node",
      "-j",
      "--no-warnings",
      "--no-playlist",
      "--geo-bypass",
      "--socket-timeout", "10",
      "--add-header", "Accept-Language: en-US,en;q=0.9",
      "--add-header", "User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
      url
    ]);

    const data = JSON.parse(stdout);
    const title = data.title || "Streaming Media";
    const durationSec = data.duration || 0;
    let durationStr = data.duration_string;
    if (!durationStr && durationSec) {
      const minutes = Math.floor(durationSec / 60);
      const seconds = Math.floor(durationSec % 60);
      durationStr = `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
    }
    if (!durationStr) durationStr = "02:15";
    const thumbnail = data.thumbnail || (data.thumbnails && data.thumbnails.length > 0 ? data.thumbnails[data.thumbnails.length - 1].url : "");

    console.log(`[LocalExtractor] Successfully compiled: "${title}" (${durationStr}) from ${platform}`);

    return res.json({
      status: "tunnel",
      url: `/api/proxy-stream?url=${encodeURIComponent(url)}`,
      filename: `${title}.mp4`,
      duration: durationStr,
      thumbnail: thumbnail,
      platform: platform
    });
  } catch (err: any) {
    console.error(`[LocalExtractor] Local extraction failed for URL:`, err.message || err);
    let title = "Streaming Media";
    let thumbnail = "";
    if (platform === "YouTube") {
      const oembed = await fetchOembedMetadata(url);
      if (oembed) {
        title = oembed.title;
        thumbnail = oembed.thumbnail;
      }
    }
    return res.status(502).json({
      status: "error",
      text: "Local extraction failed. Ensure yt-dlp is installed or place a yt-dlp binary in the project root (./yt-dlp or ./yt-dlp.exe).",
      title,
      thumbnail
    });
  }
});

// Proxy and stream direct video files or dynamically extracted formats at user quality choices
app.get("/api/proxy-stream", async (req: express.Request, res: express.Response) => {
  let targetUrl = req.query.url as string;
  const quality = req.query.quality as string; // '1080', '720', '360', 'audio'
  const isDirect = req.query.isDirect === "true";
  const requestedFilename = req.query.filename as string | undefined;

  // Normalize nested or double-encoded proxy URLs. Clients sometimes
  // pass an already-proxied path as the `url` query param which causes
  // yt-dlp to receive a non-URL string (e.g. '/api/proxy-stream?url=...').
  try {
    if (targetUrl) {
      // Iteratively decode up to 3 times to handle nested percent-encoding
      let decoded = targetUrl;
      console.log(`[LocalStream] Normalization start, original targetUrl: ${targetUrl}`);
      for (let i = 0; i < 3; i++) {
        try {
          const next = decodeURIComponent(decoded);
          if (next === decoded) break;
          decoded = next;
        } catch (_) {
          break;
        }
      }
      console.log(`[LocalStream] Normalization after decode: ${decoded}`);

      if (decoded.startsWith('/api/proxy-stream')) {
        const inner = new URL('http://localhost' + decoded);
        let innerUrl = inner.searchParams.get('url');
        console.log(`[LocalStream] Found inner url param: ${innerUrl}`);
        if (innerUrl) {
          // Fully unescape nested encodings until we have a http(s) URL or reach limit
          for (let j = 0; j < 5; j++) {
            try {
              const maybe = decodeURIComponent(innerUrl);
              if (maybe === innerUrl) break;
              innerUrl = maybe;
            } catch (_) {
              break;
            }
          }
          console.log(`[LocalStream] Inner url after full decode: ${innerUrl}`);
          targetUrl = innerUrl;
        }
      }

      console.log(`[LocalStream] Normalization result targetUrl: ${targetUrl}`);
    }
  } catch (e) {
    console.warn('[LocalStream] Failed to normalize nested proxy URL:', e);
  }

  if (!targetUrl) return res.status(400).send("Missing target url parameter.");

  try {
    const selectedQuality = quality || "720";
    console.log(`[LocalStream] Fetching stream URL for: ${targetUrl} (Quality: ${selectedQuality}, isDirect: ${isDirect})`);

    let streamUrl = targetUrl;

    if (!isDirect) {
      let formatSelector = "bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best"; // Default to 720p with best audio if not specified or fallback

      // Prioritize mp4 or webm with both video and audio, then fallback to best available.
      if (selectedQuality === "1080") formatSelector = "bestvideo[height<=1080][ext=mp4]+bestaudio[ext=m4a]/best[height<=1080][ext=mp4]/best[height<=1080][ext=webm]/best[height<=1080]";
      else if (selectedQuality === "720") formatSelector = "bestvideo[height<=720][ext=mp4]+bestaudio[ext=m4a]/best[height<=720][ext=mp4]/best[height<=720][ext=webm]/best[height<=720]";
      else if (selectedQuality === "480") formatSelector = "bestvideo[height<=480][ext=mp4]+bestaudio[ext=m4a]/best[height<=480][ext=mp4]/best[height<=480][ext=webm]/best[height<=480]";
      else if (selectedQuality === "340") formatSelector = "bestvideo[height<=340][ext=mp4]+bestaudio[ext=m4a]/best[height<=340][ext=mp4]/best[height<=340][ext=webm]/best[height<=340]";
      else if (selectedQuality === "240") formatSelector = "bestvideo[height<=240][ext=mp4]+bestaudio[ext=m4a]/best[height<=240][ext=mp4]/best[height<=240][ext=webm]/best[height<=240]";
      else if (selectedQuality === "144") formatSelector = "bestvideo[height<=144][ext=mp4]+bestaudio[ext=m4a]/best[height<=144][ext=mp4]/best[height<=144][ext=webm]/best[height<=144]";
      else if (selectedQuality === "audio") formatSelector = "bestaudio[ext=m4a]/bestaudio";

      try {
        streamUrl = await runYtDlp([
          "--js-runtimes", "node",
          "-g",
          "-f", formatSelector,
          "--geo-bypass",
          "--socket-timeout", "10",
          "--add-header", "Accept-Language: en-US,en;q=0.9",
          "--add-header", "User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
          targetUrl
        ]);
      } catch (ytDlpErr: any) {
        console.warn(`[LocalStream] Local yt-dlp stream extraction failed:`, ytDlpErr.message || ytDlpErr);
        throw new Error("Local yt-dlp failed to extract stream. Ensure yt-dlp is installed locally (./yt-dlp or in PATH).");
      }
    }

    console.log(`[LocalStream] Tunneling download streaming to client: ${streamUrl}`);
    const response = await fetch(streamUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
        "Referer": "https://www.youtube.com/"
      }
    });

    if (!response.ok) {
      return res.status(response.status).send(`Failed to fetch source stream: ${response.statusText}`);
    }

    const contentDisposition = response.headers.get("Content-Disposition");
    const contentType = response.headers.get("Content-Type") || "video/mp4";
    const contentLength = response.headers.get("Content-Length");
    const downloadName = requestedFilename
      ? requestedFilename.replace(/[^a-zA-Z0-9._-]+/g, "_")
      : (quality === "audio" ? "media.m4a" : "media.mp4");

    if (contentDisposition) res.setHeader("Content-Disposition", contentDisposition);
    else res.setHeader("Content-Disposition", `attachment; filename="${downloadName}"`);
    res.setHeader("Content-Type", contentType);
    if (contentLength) res.setHeader("Content-Length", contentLength);

    const acceptRanges = response.headers.get("Accept-Ranges");
    if (acceptRanges) res.setHeader("Accept-Ranges", acceptRanges);

    const webStream = response.body;
    if (webStream) {
      const nodeStream = Readable.fromWeb(webStream as any);
      nodeStream.pipe(res);
    } else {
      res.status(500).send("Source stream has no body.");
    }
  } catch (err: any) {
    console.error("[LocalStream] Tunnel stream download error:", err.message || err);
    res.status(500).send(`Server failed to stream resource: ${err.message}`);
  }
});

// Resolve path to the videoSandboxx directory
const staticPath = path.join(process.cwd(), "videoSandboxx");

// Serve the static files from the videoSandboxx directory
app.use(express.static(staticPath));

// Fallback direct routes to serve the static pages
app.get("/download", (req: express.Request, res: express.Response) => {
  res.sendFile(path.join(staticPath, "download.html"));
});
app.get("/history", (req: express.Request, res: express.Response) => {
  res.sendFile(path.join(staticPath, "history.html"));
});
app.get("/about", (req: express.Request, res: express.Response) => {
  res.sendFile(path.join(staticPath, "about.html"));
});
app.get("/privacy", (req: express.Request, res: express.Response) => {
  res.sendFile(path.join(staticPath, "privacy.html"));
});
app.get("/terms", (req: express.Request, res: express.Response) => {
  res.sendFile(path.join(staticPath, "terms.html"));
});

// Catch-all for invalid API routes
app.all("/api/*", (req, res) => {
  res.status(404).json({ status: "error", text: `API endpoint ${req.method} ${req.originalUrl} does not exist.` });
});

// Fallback to index.html for other routes
app.get("*", (req, res) => {
  res.sendFile(path.join(staticPath, "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`[videoSandboxx] Static Server running on http://0.0.0.0:${PORT}`);
});
