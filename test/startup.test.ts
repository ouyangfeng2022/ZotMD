import { assert } from "chai";
import { config } from "../package.json";

/** The plugin instance lives on Zotero under its addonInstance name. */
function plugin(): any {
  return (Zotero as any)[config.addonInstance];
}

describe("startup", function () {
  it("is accepted by the running Zotero addon manager", async function () {
    const { AddonManager } = ChromeUtils.importESModule(
      "resource://gre/modules/AddonManager.sys.mjs",
    );
    const addon = await AddonManager.getAddonByID(config.addonID);
    assert.isNotNull(addon, "ZotMD must be installed in the test profile");
    assert.isTrue(addon.isCompatible, "ZotMD must support this Zotero version");
    assert.isFalse(addon.appDisabled);
  });

  it("should have plugin instance defined", function () {
    assert.isNotEmpty(plugin());
  });

  it("should expose its internal modules on api", function () {
    const api = plugin().api;
    assert.isFunction(api.zip.extractZipToDirectory);
    assert.isFunction(api.ocrTask.runOcrForItems);
    assert.isFunction(api.ocrTask.collectTargets);
    assert.isFunction(api.attachment.createMarkdownAttachment);
  });

  it("should register the item context menu entry", function () {
    const menuId = plugin().api.menu.ITEM_MENU_ID;
    const win = Zotero.getMainWindow();
    const menuItem = win.document.querySelector(`#${menuId}`);
    assert.isNotNull(menuItem, `#${menuId} was not added to the item menu`);
    assert.match(menuItem!.getAttribute("label") ?? "", /MinerU/);
  });

  it("keeps a single menu entry and removes it on unload", function () {
    const { ITEM_MENU_ID, registerItemMenu, unregisterItemMenu } =
      plugin().api.menu;
    const win = Zotero.getMainWindow();
    const selector = `#${ITEM_MENU_ID}`;
    registerItemMenu(win);
    assert.lengthOf(win.document.querySelectorAll(selector), 1);
    try {
      unregisterItemMenu(win);
      unregisterItemMenu(win);
      assert.isNull(win.document.querySelector(selector));
    } finally {
      registerItemMenu(win);
    }
    assert.lengthOf(win.document.querySelectorAll(selector), 1);
  });

  it("should register the preferences pane", function () {
    const panes = Zotero.PreferencePanes.pluginPanes.filter(
      (pane: any) => pane.pluginID === config.addonID,
    );
    assert.isNotEmpty(panes, "ZotMD preference pane was not registered");
  });

  it("should register defaults for every preference", function () {
    const keys = [
      "apiToken",
      "apiBase",
      "modelVersion",
      "language",
      "isOcr",
      "enableFormula",
      "enableTable",
      "pageRanges",
      "mdImageMode",
      "notifyOnComplete",
      "pollIntervalSec",
      "taskTimeoutMin",
    ];
    for (const key of keys) {
      assert.isDefined(
        Zotero.Prefs.get(`${config.prefsPrefix}.${key}`, true),
        `preference ${key} has no default`,
      );
    }
  });
});
