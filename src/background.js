import { lookupCardUrlInPage } from "./domLookup.js";
import { clearBadge, downloadGif, flashBadge, handleDownloadChanged } from "./downloads.js";
import { resolveDownloadUrl } from "./urlResolver.js";

const MENU_ID = "downloadGif";

/**
 * Registers the right-click context menu item cleanly.
 * Runs only on install/update/startup so normal page browsing never wakes the worker.
 */
export function registerContextMenu() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create(
      {
        id: MENU_ID,
        title: "Download gif",
        contexts: ["image", "link"]
      },
      () => {
        if (chrome.runtime.lastError) {
          console.error("Copy Gif: context menu registration failed:", chrome.runtime.lastError.message);
        }
      }
    );
  });
}

/**
 * Handles clicks on the "Download gif" context menu item.
 * @param {chrome.contextMenus.OnClickData} info
 * @param {chrome.tabs.Tab | undefined} tab
 */
export async function handleContextMenuClick(info, tab) {
  if (info.menuItemId !== MENU_ID) {
    return;
  }

  const downloadUrl = await resolveDownloadUrl(info, tab?.id, lookupCardUrlInPage);
  if (!downloadUrl) {
    await flashBadge("error");
    return;
  }

  await downloadGif(downloadUrl);
}

chrome.runtime.onInstalled.addListener(registerContextMenu);

chrome.runtime.onStartup.addListener(() => {
  clearBadge();
  registerContextMenu();
});

chrome.contextMenus.onClicked.addListener(handleContextMenuClick);
chrome.downloads.onChanged.addListener(handleDownloadChanged);
