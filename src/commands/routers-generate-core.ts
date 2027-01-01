import * as changeCase from "change-case";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
} from "fs";
import * as path from "path";

const PAGES_MARKER = "/lib/pages/";

function toPosixPath(filePath: string): string {
  return filePath.replace(/\\/g, "/");
}

export function findPackageRoot(
  startPath: string,
  fallbackRoot?: string
): string | undefined {
  let current = startPath;
  if (existsSync(current) && statSync(current).isFile()) {
    current = path.dirname(current);
  }

  while (true) {
    if (existsSync(path.join(current, "pubspec.yaml"))) {
      return current;
    }
    const parent = path.dirname(current);
    if (parent === current) {
      break;
    }
    current = parent;
  }

  const normalized = toPosixPath(startPath);
  const markerIdx = normalized.lastIndexOf(PAGES_MARKER);
  if (markerIdx !== -1) {
    return path.resolve(normalized.slice(0, markerIdx));
  }
  if (normalized.endsWith("/lib/pages")) {
    return path.resolve(normalized.slice(0, -"/lib/pages".length));
  }

  return fallbackRoot;
}

export function extractPageRelativePath(filePath: string): string | undefined {
  const normalized = toPosixPath(filePath);
  const markerIdx = normalized.lastIndexOf(PAGES_MARKER);
  if (markerIdx === -1) {
    return undefined;
  }

  const afterPages = normalized.slice(markerIdx + PAGES_MARKER.length);
  if (afterPages === "index.dart" || !afterPages.endsWith("/index.dart")) {
    return undefined;
  }

  return afterPages.slice(0, -"/index.dart".length);
}

function walkSync(
  currentDirPath: string,
  callback: (filePath: string, stat: ReturnType<typeof statSync>) => void
) {
  const entries = readdirSync(currentDirPath).sort();
  entries.forEach((name) => {
    const filePath = path.join(currentDirPath, name);
    const stat = statSync(filePath);
    if (stat.isFile()) {
      callback(filePath, stat);
    } else if (stat.isDirectory()) {
      walkSync(filePath, callback);
    }
  });
}

export function generateRoutersForDirectory(
  targetDirectory: string,
  fallbackRoot?: string
): void {
  const initializedRoots = new Set<string>();

  walkSync(targetDirectory, (filePath) => {
    const pageRelPath = extractPageRelativePath(filePath);
    if (!pageRelPath) {
      return;
    }

    const rootPath = findPackageRoot(filePath, fallbackRoot);
    if (!rootPath) {
      return;
    }

    const arrFilePath = pageRelPath.split("/");
    const modalFileName = arrFilePath.join("_");
    const filePathName = arrFilePath.join("/");
    const snakeCaseName = changeCase.snakeCase(modalFileName);
    const camelCaseName = changeCase.camelCase(modalFileName);
    const pascalCaseName = changeCase.pascalCase(
      arrFilePath[arrFilePath.length - 1]
    );

    const routersDir = path.join(rootPath, "lib", "common", "routers");
    const pagesDir = path.join(rootPath, "lib", "pages");
    const namesFile = path.join(routersDir, "names.txt");
    const pagesFile = path.join(routersDir, "pages.txt");
    const indexFile = path.join(pagesDir, "index.txt");

    if (!initializedRoots.has(rootPath)) {
      initializedRoots.add(rootPath);
      mkdirSync(routersDir, { recursive: true });
      mkdirSync(pagesDir, { recursive: true });
      if (existsSync(namesFile)) {
        rmSync(namesFile);
      }
      if (existsSync(pagesFile)) {
        rmSync(pagesFile);
      }
      if (existsSync(indexFile)) {
        rmSync(indexFile);
      }
    }

    appendFileSync(
      namesFile,
      `static const ${camelCaseName} = '/${snakeCaseName}';\r\n`,
      "utf8"
    );
    appendFileSync(
      pagesFile,
      `
      GetPage(
        name: RouteNames.${camelCaseName},
        page: () => const ${pascalCaseName}Page(),
      ),`,
      "utf8"
    );
    appendFileSync(
      indexFile,
      `export '${filePathName}/index.dart';\r\n`,
      "utf8"
    );
  });
}
