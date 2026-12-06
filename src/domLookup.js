/**
 * Self-contained DOM inspector injected on demand into the active tab frame.
 * Must NOT reference any outer-scope imports or variables because Chrome serializes
 * this function via `.toString()` before executing it in the page context.
 *
 * Given the right-clicked `srcUrl` and/or `linkUrl`, it locates the corresponding
 * element and walks up to its enclosing Google Images result card to find an
 * `a[href*="imgurl="]` link without crossing into a multi-card container.
 *
 * @param {string | null} targetSrc
 * @param {string | null} targetLink
 * @returns {string | null}
 */
export function findCardImgResUrl(targetSrc, targetLink) {
  const MAX_ANCESTOR_DEPTH = 10;

  function findTargetElement() {
    if (targetSrc) {
      const images = document.querySelectorAll("img");
      for (const img of images) {
        if (img.currentSrc === targetSrc || img.src === targetSrc) {
          return img;
        }
      }
    }

    if (targetLink) {
      const anchors = document.querySelectorAll("a[href]");
      for (const anchor of anchors) {
        if (anchor.href === targetLink) {
          return anchor;
        }
      }
    }

    const hovered = document.querySelectorAll(":hover");
    return hovered.length > 0 ? hovered[hovered.length - 1] : null;
  }

  function findImgResInAncestors(startElement) {
    let current = startElement;

    for (let depth = 0; depth < MAX_ANCESTOR_DEPTH && current && current !== document.body; depth += 1) {
      if (current instanceof HTMLAnchorElement && current.href.includes("imgurl=")) {
        return current.href;
      }

      const imgResLinks = current.querySelectorAll('a[href*="imgurl="]');
      const uniqueHrefs = new Set(Array.from(imgResLinks, (link) => link.href));

      if (uniqueHrefs.size === 1) {
        return [...uniqueHrefs][0];
      }

      // Stop climbing if we reached a grid container that holds multiple distinct cards.
      if (uniqueHrefs.size > 1) {
        break;
      }

      current = current.parentElement;
    }

    return null;
  }

  const target = findTargetElement();
  if (!target) {
    return null;
  }

  return findImgResInAncestors(target);
}

/**
 * Runs `findCardImgResUrl` inside the clicked tab/frame using the activeTab grant.
 * Returns `null` cleanly on restricted pages (e.g., chrome://, Chrome Web Store).
 *
 * @param {number} tabId
 * @param {number | undefined} frameId
 * @param {string | undefined} srcUrl
 * @param {string | undefined} linkUrl
 * @returns {Promise<string | null>}
 */
export async function lookupCardUrlInPage(tabId, frameId, srcUrl, linkUrl) {
  const target = typeof frameId === "number"
    ? { tabId, frameIds: [frameId] }
    : { tabId };

  try {
    const results = await chrome.scripting.executeScript({
      target,
      func: findCardImgResUrl,
      args: [srcUrl ?? null, linkUrl ?? null]
    });

    return results?.[0]?.result ?? null;
  } catch {
    return null;
  }
}
