import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

// The full catalog (every board's pins, notes, and sources) is about 1 MB. The
// browser gets summaries and asks for one record at a time, so no client file
// may import it, however indirectly. Types are fine: they compile to nothing.

const src = resolve("src");
const serverOnly = (file: string) => file === join(src, "lib", "boards.ts") || file.startsWith(join(src, "lib", "server") + "/");

function resolveImport(from: string, specifier: string): string | null {
  const base = specifier.startsWith("@/")
    ? join(src, specifier.slice(2))
    : specifier.startsWith(".")
      ? resolve(from, "..", specifier)
      : null;
  if (!base) return null;
  return [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts")].find((file) => /\.tsx?$/.test(file) && existsSync(file)) ?? null;
}

/** Files a module loads at run time: value imports, re-exports, and `import()`. */
function runtimeImports(file: string): string[] {
  const source = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
  const found: string[] = [];
  const add = (node: ts.Node | undefined) => {
    const target = node && ts.isStringLiteral(node) ? resolveImport(file, node.text) : null;
    if (target) found.push(target);
  };
  const visit = (node: ts.Node) => {
    if (ts.isImportDeclaration(node)) {
      const clause = node.importClause;
      const named = clause?.namedBindings;
      const onlyTypes =
        clause?.isTypeOnly ||
        (clause && !clause.name && named && ts.isNamedImports(named) && named.elements.length > 0 && named.elements.every((item) => item.isTypeOnly));
      if (!onlyTypes) add(node.moduleSpecifier);
    } else if (ts.isExportDeclaration(node)) {
      if (!node.isTypeOnly) add(node.moduleSpecifier);
    } else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      add(node.arguments[0]);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

const files = readdirSync(src, { recursive: true, encoding: "utf8" })
  .filter((file) => /\.tsx?$/.test(file))
  .map((file) => join(src, file));
const clientEntries = files.filter((file) => /^\uFEFF?["']use client["']/.test(readFileSync(file, "utf8")));

describe("client bundle boundary", () => {
  it("never reaches the full catalog or server code from a client component", () => {
    expect(clientEntries.length).toBeGreaterThan(20);
    const cameFrom = new Map<string, string | null>(clientEntries.map((file) => [file, null]));
    const queue = [...clientEntries];
    const leaks: string[] = [];
    for (let file = queue.shift(); file; file = queue.shift()) {
      if (serverOnly(file)) {
        const path: string[] = [];
        for (let step: string | null | undefined = file; step; step = cameFrom.get(step)) path.unshift(relative(src, step));
        leaks.push(path.join(" -> "));
        continue;
      }
      for (const target of runtimeImports(file)) {
        if (cameFrom.has(target)) continue;
        cameFrom.set(target, file);
        queue.push(target);
      }
    }
    expect(leaks).toEqual([]);
  });

  it("keeps the pin drawings out of the first load of the pages that open without them", () => {
    // Static imports only: `import()` is how these are meant to be reached.
    const staticImports = (file: string) => {
      const text = readFileSync(file, "utf8");
      return runtimeImports(file).filter((target) => !text.includes(`import("@/${relative(src, target).replace(/\.tsx?$/, "")}")`));
    };
    const stage = join(src, "components", "board-visual", "BoardStage.tsx");
    for (const entry of ["PinHubApp.tsx", "planner/PlannerApp.tsx", "link/LinkApp.tsx"]) {
      const seen = new Set([join(src, "components", entry)]);
      for (const file of seen) for (const target of staticImports(file)) seen.add(target);
      expect(seen.size, entry).toBeGreaterThan(10);
      expect(seen.has(stage), entry).toBe(false);
    }
  });
});
