import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { NAV_LINKS } from "@/lib/site";

const PUBLIC_SURFACE_FILES = [
  "src/app/page.tsx",
  "src/components/layout/site-header.tsx",
  "src/components/layout/site-footer.tsx",
  "src/components/layout/mobile-menu.tsx",
  "src/components/sections/hero.tsx",
  "src/components/sections/faq.tsx",
];

describe("Learn public exposure", () => {
  it("does not add Learn to the public navigation", () => {
    expect(NAV_LINKS.map((link) => link.href)).not.toContain("/learn");
    expect(NAV_LINKS.map((link) => link.label)).not.toContain("Learn");
  });

  it("does not link Learn from the public landing surface", () => {
    for (const file of PUBLIC_SURFACE_FILES) {
      const source = readFileSync(path.join(process.cwd(), file), "utf8");
      expect(source).not.toMatch(/["']\/learn(?:[/"'])/);
    }
  });
});
