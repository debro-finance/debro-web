import {
  existsSync,
  lstatSync,
  readdirSync,
  statSync,
} from "node:fs";
import path from "node:path";

import {
  LEARN_APPROVED_ASSET_DIRECTORIES,
  isSafeLearnAssetPath,
  type LearnIssue,
} from "./schema";

export type LearnAssetKind = keyof typeof LEARN_APPROVED_ASSET_DIRECTORIES;

export type PublicAssetInspection = {
  resolvedPath: string;
  insidePublicRoot: boolean;
  exists: boolean;
  isFile: boolean;
  symlink: boolean;
};

export type LearnAssetReferenceOptions = {
  article: string;
  file: string;
  field: string;
  line?: number;
  publicRoot: string;
  published: boolean;
  allowedKinds: LearnAssetKind[];
  requireAlt: boolean;
};

const FORBIDDEN_ASSET_CHARACTERS = /[\u0000-\u001f\u007f\\]/;
const EXTERNAL_SCHEME = /^[a-zA-Z][a-zA-Z\d+.-]*:/;

export function isPathInside(root: string, target: string): boolean {
  const relative = path.relative(root, target);
  return (
    relative.length > 0 &&
    relative !== ".." &&
    !relative.startsWith(`..${path.sep}`) &&
    !path.isAbsolute(relative)
  );
}

/**
 * Resolve a root-relative public asset and inspect it without following
 * symlinks. Callers must reject `symlink` results explicitly.
 */
export function inspectPublicAsset(
  publicRoot: string,
  src: string,
): PublicAssetInspection {
  const root = path.resolve(publicRoot);
  const resolvedPath = path.resolve(root, `.${src}`);

  if (!isPathInside(root, resolvedPath)) {
    return {
      resolvedPath,
      insidePublicRoot: false,
      exists: false,
      isFile: false,
      symlink: false,
    };
  }

  let symlink = false;
  let current = root;
  const relative = path.relative(root, resolvedPath);

  for (const segment of relative.split(path.sep)) {
    current = path.join(current, segment);
    try {
      if (lstatSync(/* turbopackIgnore: true */ current).isSymbolicLink()) {
        symlink = true;
        break;
      }
    } catch {
      break;
    }
  }

  let exists = false;
  let isFile = false;
  try {
    const stat = statSync(/* turbopackIgnore: true */ resolvedPath);
    exists = true;
    isFile = stat.isFile();
  } catch {
    // Missing files are reported by the caller.
  }

  return {
    resolvedPath,
    insidePublicRoot: true,
    exists,
    isFile,
    symlink,
  };
}

function assetIssue(
  options: LearnAssetReferenceOptions,
  message: string,
  field = options.field,
): LearnIssue {
  return {
    article: options.article,
    file: options.file,
    field,
    line: options.line,
    message,
  };
}

/**
 * Shared validation for every image/asset reference: Markdown images, the
 * Figure component, cover images and Open Graph images.
 */
export function validateLearnAssetReference(
  src: string | null | undefined,
  alt: string | null | undefined,
  options: LearnAssetReferenceOptions,
): LearnIssue[] {
  const issues: LearnIssue[] = [];
  const value = typeof src === "string" ? src.trim() : "";

  if (!value) {
    issues.push(assetIssue(options, "Images must include a source."));
    return issues;
  }

  if (typeof src === "string" && src !== src.trim()) {
    issues.push(assetIssue(options, "Image paths must not have surrounding whitespace."));
  }

  if (value.startsWith("//") || EXTERNAL_SCHEME.test(value)) {
    const directories = options.allowedKinds
      .map((kind) => LEARN_APPROVED_ASSET_DIRECTORIES[kind])
      .join(" or ");
    issues.push(
      assetIssue(
        options,
        `Remote images are not allowed. Article images must be local files under ${directories}.`,
      ),
    );
    return issues;
  }

  if (FORBIDDEN_ASSET_CHARACTERS.test(value)) {
    issues.push(
      assetIssue(
        options,
        "Image paths must not contain backslashes or control characters.",
      ),
    );
    return issues;
  }

  if (!options.allowedKinds.some((kind) => isSafeLearnAssetPath(value, kind))) {
    const directories = options.allowedKinds
      .map((kind) => LEARN_APPROVED_ASSET_DIRECTORIES[kind])
      .join(" or ");
    issues.push(
      assetIssue(
        options,
        `Article images must be local files under ${directories}.`,
      ),
    );
    return issues;
  }

  if (options.requireAlt && (!alt || alt.trim().length === 0)) {
    issues.push(assetIssue(options, "Images must include alternative text."));
  }

  const inspection = inspectPublicAsset(options.publicRoot, value);

  if (!inspection.insidePublicRoot) {
    issues.push(
      assetIssue(options, "Image path resolves outside the public directory."),
    );
    return issues;
  }

  if (inspection.symlink) {
    issues.push(assetIssue(options, "Images must not use symbolic links."));
    return issues;
  }

  if (options.published && (!inspection.exists || !inspection.isFile)) {
    issues.push(
      assetIssue(options, `Published image does not exist: ${value}`),
    );
  }

  if (!options.published && inspection.exists) {
    issues.push(
      assetIssue(
        options,
        "Draft article images must not be publicly served. Remove the public asset until the article is published.",
      ),
    );
  }

  return issues;
}

/**
 * Scan the committed public Learn directory. Every file must be referenced by
 * a published article, except repository placeholders such as `.gitkeep`.
 * Symlinks are rejected so the deployed asset tree cannot escape /public.
 */
export function collectUnreferencedPublicLearnAssets(
  publicRoot: string,
  referencedAssets: ReadonlySet<string>,
  issues: LearnIssue[],
): void {
  const learnRoot = path.join(publicRoot, "learn");

  if (!existsSync(/* turbopackIgnore: true */ learnRoot)) {
    return;
  }

  let learnRootStat;
  try {
    learnRootStat = lstatSync(/* turbopackIgnore: true */ learnRoot);
  } catch {
    return;
  }

  if (learnRootStat.isSymbolicLink()) {
    issues.push({
      file: path.relative(process.cwd(), learnRoot),
      message: "public/learn must not be a symbolic link.",
    });
    return;
  }

  if (!learnRootStat.isDirectory()) {
    issues.push({
      file: path.relative(process.cwd(), learnRoot),
      message: "public/learn must be a directory.",
    });
    return;
  }

  const walk = (directory: string): void => {
    let entries;
    try {
      entries = readdirSync(/* turbopackIgnore: true */ directory, {
        withFileTypes: true,
      });
    } catch {
      return;
    }

    for (const entry of entries) {
      const fullPath = path.join(directory, entry.name);

      if (entry.isSymbolicLink()) {
        issues.push({
          file: path.relative(process.cwd(), fullPath),
          message: "Public Learn assets must not use symbolic links.",
        });
        continue;
      }

      if (entry.isDirectory()) {
        walk(fullPath);
        continue;
      }

      if (!entry.isFile()) {
        continue;
      }

      if (entry.name === ".gitkeep") {
        continue;
      }

      const publicPath = `/${path
        .relative(publicRoot, fullPath)
        .split(path.sep)
        .join("/")}`;

      if (!referencedAssets.has(publicPath)) {
        issues.push({
          file: path.relative(process.cwd(), fullPath),
          message: `Unreferenced public Learn asset "${publicPath}". Store unpublished assets outside public/learn/ and add only assets referenced by published articles.`,
        });
      }
    }
  };

  walk(learnRoot);
}
