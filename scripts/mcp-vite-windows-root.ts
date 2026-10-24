import { win32 } from "node:path";
import type { Plugin, ResolvedConfig } from "vite";

/**
 * mcp-js 3.3.0 compares Vite's slash-normalized root with native paths from
 * node:path on Windows. Pass a native root to that plugin without changing the
 * resolved config used by Vite or any other plugin.
 */
export function withNativeWindowsRoot(plugin: Plugin, platform = process.platform): Plugin {
  if (platform !== "win32") return plugin;
  const original = plugin.configResolved;
  if (typeof original !== "function") {
    throw new Error("The MCP plugin configResolved hook changed; review the Windows root adapter.");
  }

  return {
    ...plugin,
    configResolved(config: ResolvedConfig) {
      return original.call(this, { ...config, root: win32.normalize(config.root) });
    },
  };
}
