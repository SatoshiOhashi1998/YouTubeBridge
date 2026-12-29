(() => {
  "use strict";
  const BUTTON_CLASS = "youtube-bridge-button";
  const PLAYER_ATTR = "data-youtube-bridge-button";
  const LATER_ATTR = "data-youtube-bridge-watch-later";
  const RENDERERS = ["ytd-rich-item-renderer","ytd-video-renderer","ytd-compact-video-renderer","ytd-grid-video-renderer","ytd-playlist-video-renderer","ytd-watch-card-compact-video-renderer","yt-lockup-view-model"].join(",");
  const LINKS = ['a#thumbnail[href*="/watch"]','a[href*="/watch?v="]'].join(",");

  function getVideoId(href) {
    try {
      const url = new URL(href, location.origin);
      const id = url.pathname === "/watch" ? url.searchParams.get("v") : null;
      return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
    } catch { return null; }
  }

  function findVideoLink(renderer) {
    for (const link of renderer.querySelectorAll(LINKS)) {
      const id = getVideoId(link.getAttribute("href") || link.href);
      if (id) return { link, videoId: id };
    }
    return null;
  }

  function details(renderer, video) {
    const titleEl = renderer.querySelector("#video-title, a.yt-lockup-metadata-view-model__title, h3 a");
    const channelEl = renderer.querySelector("ytd-channel-name a, #channel-name a, .yt-lockup-metadata-view-model__metadata a");
    const img = renderer.querySelector("ytd-thumbnail img, img");
    return {
      videoId: video.videoId,
      title: titleEl?.getAttribute("title")?.trim() || titleEl?.textContent?.trim() || video.link.title || "タイトル不明",
      channelName: channelEl?.textContent?.trim() || "",
      thumbnailUrl: img?.currentSrc || img?.src || `https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg`,
      videoUrl: `https://www.youtube.com/watch?v=${video.videoId}`,
      addedAt: new Date().toISOString()
    };
  }

  function makeButton(attr, label, title, extraClass = "") {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `${BUTTON_CLASS} ${extraClass}`.trim();
    button.setAttribute(attr, "");
    button.textContent = label;
    button.title = title;
    return button;
  }

  function stop(event) {
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
  }

  function updateRenderer(renderer) {
    const video = findVideoLink(renderer);
    if (!video) {
      renderer.querySelectorAll(`[${PLAYER_ATTR}], [${LATER_ATTR}]`).forEach(el => el.remove());
      return;
    }
    const thumbnail = video.link.closest("ytd-thumbnail") || video.link.parentElement;
    const host = thumbnail?.parentElement;
    if (!host) return;
    if (getComputedStyle(host).position === "static") host.style.position = "relative";

    let player = renderer.querySelector(`[${PLAYER_ATTR}]`);
    if (!player) player = makeButton(PLAYER_ATTR, "MediaPlayerで開く", "この動画をPersonalHub MediaPlayerで開く");
    if (player.parentElement !== host) host.appendChild(player);
    player.dataset.videoId = video.videoId;
    player.onclick = event => {
      stop(event);
      const url = new URL("http://localhost:5000/react/MediaPlayer/watch");
      url.searchParams.set("v", player.dataset.videoId);
      url.searchParams.set("type", "youtube");
      window.open(url.toString(), "_blank", "noopener,noreferrer");
    };

    let later = renderer.querySelector(`[${LATER_ATTR}]`);
    if (!later) later = makeButton(LATER_ATTR, "あとでみるに追加", "PersonalHubのあとでみるに追加", "youtube-bridge-watch-later-button");
    if (later.parentElement !== host) host.appendChild(later);
    later.dataset.videoId = video.videoId;
    later.onclick = async event => {
      stop(event);
      if (later.dataset.status === "saving" || later.dataset.status === "saved") return;
      later.dataset.status = "saving";
      later.disabled = true;
      later.textContent = "追加中…";
      try {
        const result = await chrome.runtime.sendMessage({
          type: "YOUTUBEBRIDGE_ADD_WATCH_LATER",
          video: details(renderer, video)
        });
        if (!result?.success) throw new Error(result?.error || "登録に失敗しました");
        later.dataset.status = "saved";
        later.textContent = "あとでみるに追加済み";
        later.title = "PersonalHubのあとでみるに登録済みです";
      } catch (error) {
        later.dataset.status = "idle";
        later.textContent = "あとでみるに追加";
        later.title = error?.message || "登録に失敗しました";
      } finally {
        later.disabled = later.dataset.status === "saved";
      }
    };
  }

  function scan(root = document) {
    if (root instanceof Element && root.matches(RENDERERS)) updateRenderer(root);
    root.querySelectorAll?.(RENDERERS).forEach(updateRenderer);
  }
  let queued = false;
  function queueScan() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; scan(); });
  }
  new MutationObserver(queueScan).observe(document.documentElement, {
    childList: true, subtree: true, attributes: true, attributeFilter: ["href"]
  });
  scan();
  let lastUrl = location.href;
  setInterval(() => {
    if (location.href !== lastUrl) { lastUrl = location.href; queueScan(); }
  }, 500);
})();