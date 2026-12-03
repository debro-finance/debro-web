import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { NAV_LINKS, getPrimaryNavLinksForExposure } from "@/lib/site";

const PUBLIC_SURFACE_FILES = [
  "src/app/page.tsx",
  "src/components/sections/hero.tsx",
  "src/components/sections/faq.tsx",
];

describe("Learn public exposure", () => {
  it("adds Learn to the primary navigation only when the release gate is enabled", () => {
    const disabled = getPrimaryNavLinksForExposure(false);
    expect(disabled).toEqual(NAV_LINKS);
    expect(disabled.map((link) => link.href)).not.toContain("/learn");
    expect(disabled.map((link) => link.label)).not.toContain("Learn");

    const enabled = getPrimaryNavLinksForExposure(true);
    expect(enabled).toEqual([...NAV_LINKS, { href: "/learn", label: "Learn" }]);
    expect(enabled.slice(0, NAV_LINKS.length)).toEqual(NAV_LINKS);
  });

  it("keeps the institutional anchors first and appends Learn last", () => {
    const enabled = getPrimaryNavLinksForExposure(true);

    expect(enabled.map((link) => link.href)).toEqual([
      "#how-it-works",
      "#why-debro",
      "#security",
      "#faq",
      "/learn",
    ]);
  });

  it("does not link Learn from the public landing surface", () => {
    for (const file of PUBLIC_SURFACE_FILES) {
      const source = readFileSync(path.join(process.cwd(), file), "utf8");
      expect(source).not.toMatch(/["']\/learn(?:[/"'])/);
    }
  });
});
