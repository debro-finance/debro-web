import type { MDXComponents } from "mdx/types";

import { createLearnMdxComponents } from "@/components/learn/editorial";

const components: MDXComponents = createLearnMdxComponents([]);

export function useMDXComponents(): MDXComponents {
  return components;
}
