(() => {
  "use strict";

  const BUTTON_CLASS = "youtube-bridge-button";
  const BUTTON_ATTRIBUTE = "data-youtube-bridge-button";
  const VIDEO_RENDERER_SELECTOR = [
    "ytd-rich-item-renderer",
    "ytd-video-renderer",
    "ytd-compact-video-renderer",
    "ytd-grid-video-renderer",
    "ytd-playlist-video-renderer",
    "ytd-watch-card-compact-video-renderer",
    "yt-lockup-view-model"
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

  function createButton() {
    const button = document.createElement("button");
    button.type = "button";
    button.className = BUTTON_CLASS;
    button.setAttribute(BUTTON_ATTRIBUTE, "");
    button.textContent = "MediaPlayerで開く";
    button.title = "この動画をPersonalHub MediaPlayerで開く";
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

    // Keep the button outside ytd-thumbnail. If it is a child of the
    // thumbnail, YouTube treats hovering the button as hovering the video
    // and starts its preview before the button can be clicked.
    const buttonHost = thumbnail.parentElement;
    if (!buttonHost) return;
    if (getComputedStyle(buttonHost).position === "static") {
      buttonHost.style.position = "relative";
    }

    let button = renderer.querySelector(`[${BUTTON_ATTRIBUTE}]`);
    if (!button) {
      button = createButton();
    }
    if (button.parentElement !== buttonHost) {
      buttonHost.appendChild(button);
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
      // Open from the explicit user click, while cancelling the enclosing
      // YouTube thumbnail link so the current tab stays on the listing page.
      window.open(targetUrl.toString(), "_blank", "noopener,noreferrer");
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
