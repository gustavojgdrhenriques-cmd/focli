import { describe, expect, it } from "vitest";
import { win32 } from "node:path";
import type { Plugin, ResolvedConfig } from "vite";
import { withNativeWindowsRoot } from "../../scripts/mcp-vite-windows-root";

describe("MCP Vite root on Windows", () => {
  it("passes a native root only to the MCP hook so its route containment check succeeds", () => {
    const viteConfig = { root: "C:/focli/project" } as ResolvedConfig;
    let receivedRoot = "";
    const plugin: Plugin = {
      name: "mcp-probe",
      configResolved(config) {
        receivedRoot = config.root;
        const route = win32.resolve(config.root, "src/routes");
        expect(route.startsWith(config.root + win32.sep)).toBe(true);
      },
    };

    const wrapped = withNativeWindowsRoot(plugin, "win32");
    expect(typeof wrapped.configResolved).toBe("function");
    if (typeof wrapped.configResolved === "function") {
      wrapped.configResolved.call({} as never, viteConfig);
    }
    expect(receivedRoot).toBe("C:\\focli\\project");
    expect(viteConfig.root).toBe("C:/focli/project");
  });

  it("leaves the plugin unchanged on Linux", () => {
    const plugin: Plugin = { name: "mcp-probe" };
    expect(withNativeWindowsRoot(plugin, "linux")).toBe(plugin);
  });
});
