import { createRequire } from "node:module";
import { expect, it } from "vitest";

it("SVGO resolves descendant and attribute selectors with the patched parser", () => {
  const fromProject = createRequire(import.meta.url);
  const fromAstro = createRequire(fromProject.resolve("astro"));
  const { optimize } = fromAstro("svgo");
  const { data } = optimize(
    '<svg xmlns="http://www.w3.org/2000/svg"><style>g > path[data-tone="warm"] { fill: red }</style><g><path data-tone="warm" d="M0 0h5"/><path data-tone="cool" d="M1 1h5"/></g></svg>',
    { plugins: ["inlineStyles"] },
  );
  expect(data).not.toContain("<style");
  expect(data).toMatch(/<path data-tone="warm"[^>]*style="fill:red"/);
  expect(data).toContain('<path data-tone="cool" d="M1 1h5"/>');
});
