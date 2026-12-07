/** Item context menu entry, using XUL to retain Zotero 7 compatibility. */

import { getString } from "../utils/locale";
import { runOcrForItems } from "./ocrTask";

export const ITEM_MENU_ID = "zotmd-itemmenu-ocr";

const menuCleanup = new WeakMap<Window, () => void>();

export function registerItemMenu(win: _ZoteroTypes.MainWindow): void {
  if (menuCleanup.has(win)) return;
  const popup = win.document.querySelector(
    "#zotero-itemmenu",
  ) as XUL.MenuPopup | null;
  if (!popup) {
    ztoolkit.log("Item context menu popup not found; skipping registration");
    return;
  }
  const menuItem = win.document.createXULElement("menuitem");
  menuItem.id = ITEM_MENU_ID;
  menuItem.setAttribute("label", getString("menuitem-ocr"));
  if (!Zotero.isMac) menuItem.classList.add("menuitem-iconic");
  menuItem.setAttribute(
    "style",
    `list-style-image: url(chrome://${addon.data.config.addonRef}/content/icons/favicon@0.5x.png)`,
  );
  const updateDisabled = (event: Event) => {
    if (event.target !== popup) return;
    if (hasRunnableSelection()) menuItem.removeAttribute("disabled");
    else menuItem.setAttribute("disabled", "true");
  };
  const runCommand = () => {
    void onOcrCommand();
  };
  popup.addEventListener("popupshowing", updateDisabled);
  menuItem.addEventListener("command", runCommand);
  popup.appendChild(menuItem);
  menuCleanup.set(win, () => {
    popup.removeEventListener("popupshowing", updateDisabled);
    menuItem.removeEventListener("command", runCommand);
    menuItem.remove();
  });
}

export function unregisterItemMenu(win: Window): void {
  menuCleanup.get(win)?.();
  menuCleanup.delete(win);
}

async function onOcrCommand(): Promise<void> {
  const pane = Zotero.getActiveZoteroPane();
  const items = (pane?.getSelectedItems() ?? []).filter(
    (item) => item && !item.deleted,
  );
  await runOcrForItems(items);
}

/**
 * Cheap synchronous check used to grey out the menu entry. The real validation
 * (file exists, type supported) happens once the command runs.
 */
function hasRunnableSelection(): boolean {
  const pane = Zotero.getActiveZoteroPane();
  const items = pane?.getSelectedItems() ?? [];
  return items.some((item) => {
    if (item.isAttachment()) {
      return item.isFileAttachment();
    }
    return item.isRegularItem() && item.getAttachments().length > 0;
  });
}
