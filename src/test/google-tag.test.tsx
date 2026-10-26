import { runInNewContext } from "node:vm";
import type { ComponentType, PropsWithChildren } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-router")>()),
  HeadContent: () => <meta name="test-head-content" content="present" />,
  Scripts: () => null,
}));

import { AdSenseLoader, Route } from "@/routes/__root";

function renderShell(page: string) {
  const { shellComponent: Shell } = Route.options as unknown as {
    shellComponent: ComponentType<PropsWithChildren>;
  };
  const html = renderToStaticMarkup(
    <Shell>
      <main>{page}</main>
    </Shell>,
  );
  return new DOMParser().parseFromString(html, "text/html");
}

describe("Google tag in the shared page shell", () => {
  for (const page of ["Página pública", "Área Free", "Área Premium"]) {
    it(`renders one tag at the start of head for ${page}`, () => {
      const doc = renderShell(page);
      const loaders = doc.querySelectorAll('script[src*="googletagmanager.com/gtag/js"]');
      expect(loaders).toHaveLength(1);
      expect(loaders[0]?.parentElement).toBe(doc.head);
      expect(loaders[0]!.getAttribute("src")).toBe(
        "https://www.googletagmanager.com/gtag/js?id=G-NSWHCDRVK0",
      );
      expect(loaders[0]!.hasAttribute("async")).toBe(true);
      expect(doc.head.querySelectorAll("script[data-focli-gtag-config]")).toHaveLength(1);
      expect(doc.head.querySelector('meta[name="test-head-content"]')).not.toBeNull();
    });
  }

  it("initializes the provided account once while preserving queued data", () => {
    const doc = renderShell("Focli");
    const existing = ["existing-event"];
    const context = { dataLayer: [existing] };
    runInNewContext(doc.head.querySelector("script[data-focli-gtag-config]")!.textContent!, {
      window: context,
      dataLayer: context.dataLayer,
    });
    expect(context.dataLayer[0]).toBe(existing);
    const commands = context.dataLayer.slice(1).map((entry) => Array.from(entry));
    expect(commands).toHaveLength(2);
    expect(commands[0]![0]).toBe("js");
    expect(commands[1]).toEqual(["config", "G-NSWHCDRVK0"]);
  });
});

describe("AdSense loader in the shared page shell", () => {
  const adSelector =
    'script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client="]';
  afterEach(() => {
    cleanup();
    document.head.querySelectorAll(adSelector).forEach((script) => script.remove());
  });

  it("keeps the DOM-mutating loader out of SSR on public, Free and Premium pages", () => {
    for (const page of ["Página pública", "Área Free", "Área Premium"]) {
      const doc = renderShell(page);
      expect(
        doc.querySelectorAll(
          'script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]',
        ),
      ).toHaveLength(0);
    }
  });

  it("adds the supplied script once to head after mounting", () => {
    const { rerender } = render(<AdSenseLoader />);
    rerender(<AdSenseLoader />);
    const scripts = document.head.querySelectorAll(adSelector);
    expect(scripts).toHaveLength(1);
    expect(scripts[0]?.getAttribute("src")).toBe(
      "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1264583565053867",
    );
    expect(scripts[0]?.hasAttribute("async")).toBe(true);
    expect(scripts[0]?.getAttribute("crossorigin")).toBe("anonymous");
  });

  it("does not duplicate the script when the loader remounts", () => {
    const first = render(<AdSenseLoader />);
    first.unmount();
    render(<AdSenseLoader />);
    expect(document.head.querySelectorAll(adSelector)).toHaveLength(1);
  });
});
