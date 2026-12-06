# Privacy Policy — Copy Gif

**Last updated:** December 7, 2026

Copy Gif is a Chrome extension that lets you right-click GIF results on Google Images and download them directly to your computer.

## Data Collection

Copy Gif **does not collect, store, sell, or transmit any personal or browsing data**.

- No analytics, telemetry, or tracking scripts.
- No remote servers, accounts, or external APIs operated by the developer.
- No browsing history or page content ever leaves your browser.

## How Permissions Are Used

All extension actions run locally in your browser and only when you explicitly click **Download gif**:

- **Context Menus (`contextMenus`):** Adds the "Download gif" right-click option on images and links.
- **Active Tab & Scripting (`activeTab`, `scripting`):** Inspects the active tab only on click (if the link URL does not already contain the media URL) to locate the clicked image card's GIF URL.
- **Downloads (`downloads`):** Saves the selected GIF to your Downloads folder and reveals it in your file manager when complete.
- **Session Storage (`storage`):** Temporarily tracks download IDs in local session storage so completed files can be revealed, then immediately deletes each ID once finished.

## Third-Party Media Hosts

When you download a GIF, Chrome fetches the file directly from the third-party website hosting that image, subject to that website's own privacy policy.

## Contact

If you have questions about this policy, please open an issue at:
https://github.com/znydd/copy-gif/issues
