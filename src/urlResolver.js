const GOOGLE_THUMBNAIL_HOST_RE = /^encrypted-tbn\d*\.gstatic\.com$/i;
const DIRECT_MEDIA_PATH_RE = /\.(gif|webp|png|jpe?g|avif|mp4|webm)$/i;

/**
 * Validates that a string is a well-formed http(s) URL and returns its parsed URL object.
 * @param {unknown} rawUrl
 * @returns {URL | null}
 */
export function parseHttpUrl(rawUrl) {
  if (typeof rawUrl !== "string" || !rawUrl.trim()) {
    return null;
  }

  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed;
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Extracts the original media URL from a Google Images `/imgres?imgurl=...` link.
 * Note: URLSearchParams.get() already percent-decodes once, so we must not decode again.
 * @param {unknown} rawUrl
 * @returns {string | null}
 */
export function extractGoogleImgUrl(rawUrl) {
  const parsed = parseHttpUrl(rawUrl);
  if (!parsed) {
    return null;
  }

  const imgUrl = parsed.searchParams.get("imgurl");
  const validatedImgUrl = parseHttpUrl(imgUrl);
  return validatedImgUrl ? validatedImgUrl.href : null;
}

/**
 * Returns true if the URL points to Google's static low-resolution thumbnail proxy.
 * @param {URL | unknown} rawUrl
 * @returns {boolean}
 */
export function isGoogleThumbnailUrl(rawUrl) {
  const parsed = rawUrl instanceof URL ? rawUrl : parseHttpUrl(rawUrl);
  return parsed ? GOOGLE_THUMBNAIL_HOST_RE.test(parsed.hostname) : false;
}

/**
 * Returns true if the URL's path directly ends with a known image or animation extension.
 * @param {URL | unknown} rawUrl
 * @returns {boolean}
 */
export function isDirectMediaUrl(rawUrl) {
  const parsed = rawUrl instanceof URL ? rawUrl : parseHttpUrl(rawUrl);
  return parsed ? DIRECT_MEDIA_PATH_RE.test(parsed.pathname) : false;
}

/**
 * Resolves the best downloadable GIF/media URL for a context-menu click.
 *
 * Priority order:
 *  1. Direct `imgurl=` parameter on `info.linkUrl` (standard Google Images grid link).
 *  2. Direct non-thumbnail `http(s)` `info.srcUrl` (already a full media image).
 *  3. On-demand DOM card lookup via `lookupInPage` (finds the card's `imgurl=` link).
 *  4. Direct media `info.linkUrl` fallback (e.g., a link ending in `.gif`).
 *
 * @param {chrome.contextMenus.OnClickData} info
 * @param {number | undefined} tabId
 * @param {(tabId: number, frameId: number | undefined, srcUrl: string | undefined, linkUrl: string | undefined) => Promise<string | null>} lookupInPage
 * @returns {Promise<string | null>}
 */
export async function resolveDownloadUrl(info, tabId, lookupInPage) {
  const directGoogleUrl = extractGoogleImgUrl(info.linkUrl);
  if (directGoogleUrl) {
    return directGoogleUrl;
  }

  const parsedSrcUrl = parseHttpUrl(info.srcUrl);
  if (parsedSrcUrl && !isGoogleThumbnailUrl(parsedSrcUrl)) {
    return parsedSrcUrl.href;
  }

  if (typeof tabId === "number") {
    const domCandidate = await lookupInPage(tabId, info.frameId, info.srcUrl, info.linkUrl);
    const extractedFromDom = extractGoogleImgUrl(domCandidate);
    if (extractedFromDom) {
      return extractedFromDom;
    }
  }

  const parsedLinkUrl = parseHttpUrl(info.linkUrl);
  if (parsedLinkUrl && isDirectMediaUrl(parsedLinkUrl)) {
    return parsedLinkUrl.href;
  }

  return null;
}
