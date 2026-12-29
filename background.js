"use strict";

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== "YOUTUBEBRIDGE_ADD_WATCH_LATER") return false;

  (async () => {
    try {
      const response = await fetch("http://localhost:5000/api/watch-later", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(message.video)
      });
      let payload = null;
      try { payload = await response.json(); } catch { /* non-JSON error */ }
      if (!response.ok || payload?.success === false) {
        sendResponse({
          success: false,
          error: payload?.error || payload?.message || `PersonalHub API error (${response.status})`
        });
        return;
      }
      sendResponse({ success: true, data: payload?.data ?? null });
    } catch (error) {
      sendResponse({ success: false, error: error?.message || "PersonalHubに接続できません" });
    }
  })();
  return true;
});
