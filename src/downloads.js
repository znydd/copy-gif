const PENDING_KEY_PREFIX = "pendingDownload_";
const BADGE_DURATION_MS = 2200;

const BADGE_STYLES = {
  success: { text: "OK", color: "#15803d" },
  error: { text: "!", color: "#d60000" }
};

const finalizingIds = new Set();
let badgeResetTimer = null;

function pendingKey(downloadId) {
  return `${PENDING_KEY_PREFIX}${downloadId}`;
}

/**
 * Shows a brief status badge on the extension icon so users get feedback
 * without needing notifications or console inspection.
 * @param {"success" | "error"} kind
 */
export async function flashBadge(kind) {
  const style = BADGE_STYLES[kind];
  if (!style) {
    return;
  }

  if (badgeResetTimer !== null) {
    clearTimeout(badgeResetTimer);
  }

  try {
    await chrome.action.setBadgeBackgroundColor({ color: style.color });
    await chrome.action.setBadgeText({ text: style.text });
  } catch {
    return;
  }

  badgeResetTimer = setTimeout(clearBadge, BADGE_DURATION_MS);
}

/**
 * Clears any pending badge text (useful on browser startup).
 */
export function clearBadge() {
  if (badgeResetTimer !== null) {
    clearTimeout(badgeResetTimer);
    badgeResetTimer = null;
  }
  chrome.action.setBadgeText({ text: "" }).catch(() => {});
}

/**
 * Removes tracking metadata for a download and reveals the file once if completed.
 * Guarded against duplicate calls between `downloads.search()` and `downloads.onChanged`.
 * @param {number} downloadId
 * @param {"complete" | "interrupted"} finalState
 */
async function finalizeDownload(downloadId, finalState) {
  if (finalizingIds.has(downloadId)) {
    return;
  }

  finalizingIds.add(downloadId);
  try {
    const key = pendingKey(downloadId);
    const stored = await chrome.storage.session.get(key);
    if (!stored[key]) {
      return;
    }

    await chrome.storage.session.remove(key);

    if (finalState === "complete") {
      chrome.downloads.show(downloadId);
      await flashBadge("success");
    } else {
      await flashBadge("error");
    }
  } finally {
    finalizingIds.delete(downloadId);
  }
}

/**
 * Starts downloading the resolved GIF URL and registers it in session storage
 * so auto-reveal survives MV3 service worker restarts and fast cache completions.
 * @param {string} url
 * @returns {Promise<number | null>}
 */
export async function downloadGif(url) {
  try {
    const downloadId = await chrome.downloads.download({
      url,
      conflictAction: "uniquify",
      saveAs: false
    });

    if (typeof downloadId !== "number") {
      await flashBadge("error");
      return null;
    }

    await chrome.storage.session.set({ [pendingKey(downloadId)]: true });

    // Catch instant/cached completions that finished before the storage write settled.
    const [item] = await chrome.downloads.search({ id: downloadId });
    if (item?.state === "complete" || item?.state === "interrupted") {
      await finalizeDownload(downloadId, item.state);
    }

    return downloadId;
  } catch (error) {
    console.error("Copy Gif: download failed for URL:", url, error);
    await flashBadge("error");
    return null;
  }
}

/**
 * Top-level MV3 listener handler for `chrome.downloads.onChanged`.
 * @param {chrome.downloads.DownloadDelta} delta
 */
export async function handleDownloadChanged(delta) {
  const nextState = delta?.state?.current;
  if (nextState !== "complete" && nextState !== "interrupted") {
    return;
  }

  await finalizeDownload(delta.id, nextState);
}
