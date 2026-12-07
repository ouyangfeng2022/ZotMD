import { BasicTool, ProgressWindowHelper } from "zotero-plugin-toolkit";
import { config } from "../../package.json";

export function createZToolkit() {
  const toolkit = new BasicTool();
  toolkit.basicOptions.log.prefix = `[${config.addonName}]`;
  toolkit.basicOptions.log.disableConsole = __env__ === "production";
  ProgressWindowHelper.setIconURI(
    "default",
    `chrome://${config.addonRef}/content/icons/favicon.png`,
  );
  return Object.assign(toolkit, { ProgressWindow: ProgressWindowHelper });
}
