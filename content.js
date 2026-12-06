(() => {
  "use strict";

  const BUTTON_CLASS = "youtube-bridge-button";
  const BUTTON_ATTRIBUTE = "data-youtube-bridge-button";
  const VIDEO_RENDERER_SELECTOR = [
    "ytd-rich-item-renderer",
    "ytd-video-renderer",
    "ytd-compact-video-renderer",
    "ytd-grid-video-renderer",
    "ytd-playlist-video-renderer"
  ].join(",");

  const VIDEO_LINK_SELECTOR = [
    'a#thumbnail[href*="/watch"]',
    'a[href*="/watch?v="]'
  ].join(",");

  function getVideoId(href) {
    try {
      const url = new URL(href, window.location.origin);
      if (url.pathname !== "/watch") return null;

      const videoId = url.searchParams.get("v");
      return videoId && /^[\w-]{11}$/.test(videoId) ? videoId : null;
    } catch {
      return null;
    }
  }

  function findVideoLink(renderer) {
    const links = renderer.querySelectorAll(VIDEO_LINK_SELECTOR);
    for (const link of links) {
      const videoId = getVideoId(link.getAttribute("href") || link.href);
      if (videoId) return { link, videoId };
    }
    return null;
  }

  function createButton(videoId) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = BUTTON_CLASS;
    button.setAttribute(BUTTON_ATTRIBUTE, "");
    button.textContent = "MediaPlayerで開く";
    button.title = "この動画をPersonalHub MediaPlayerで開く";
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      const targetUrl = new URL(
        "http://localhost:5000/react/MediaPlayer/watch"
      );
      targetUrl.searchParams.set("v", videoId);
      targetUrl.searchParams.set("type", "youtube");
      window.location.assign(targetUrl.toString());
    });

    return button;
  }

  function updateRenderer(renderer) {
    const video = findVideoLink(renderer);
    if (!video) {
      renderer.querySelectorAll(`[${BUTTON_ATTRIBUTE}]`).forEach((button) => {
        button.remove();
      });
      return;
    }

    const thumbnail = video.link.closest("ytd-thumbnail") ||
      video.link.parentElement;

    if (!thumbnail) return;

    let button = thumbnail.querySelector(`[${BUTTON_ATTRIBUTE}]`);
    if (!button) {
      button = createButton(video.videoId);
      thumbnail.appendChild(button);
    }

    button.dataset.videoId = video.videoId;
    button.onclick = (event) => {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      const targetUrl = new URL(
        "http://localhost:5000/react/MediaPlayer/watch"
      );
      targetUrl.searchParams.set("v", button.dataset.videoId);
      targetUrl.searchParams.set("type", "youtube");
      window.location.assign(targetUrl.toString());
    };
  }

  function scan(root = document) {
    if (root instanceof Element && root.matches(VIDEO_RENDERER_SELECTOR)) {
      updateRenderer(root);
    }

    root.querySelectorAll?.(VIDEO_RENDERER_SELECTOR).forEach(updateRenderer);
  }

  let scanQueued = false;
  function queueScan() {
    if (scanQueued) return;
    scanQueued = true;
    requestAnimationFrame(() => {
      scanQueued = false;
      scan();
    });
  }

  const observer = new MutationObserver(queueScan);
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["href"]
  });

  scan();

  // YouTube uses client-side navigation; rescan after URL changes.
  let lastUrl = location.href;
  setInterval(() => {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      queueScan();
    }
  }, 500);
})();
