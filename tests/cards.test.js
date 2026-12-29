import { validateSvg } from "dev-readme-stats";
import { expect, test } from "vitest";
import { parseOptions, relativeSvg, validateQuery } from "../cards.js";

test("normaliza CSV, valores repetidos, emoji, nulos, booleanos y ceros", () => {
  expect(parseOptions("?hide=one&hide=two&custom_title=A%26B+🚀")).toEqual({
    hide: "one,two",
    custom_title: "A&B 🚀",
  });
  expect(
    parseOptions(
      '{"hide":["a","b"],"show_icons":false,"langs_count":0,"missing":null}',
    ),
  ).toEqual({ hide: "a,b", show_icons: "false", langs_count: "0" });
});
test.each([
  "{",
  "[1]",
  "username=dev&username=other",
  "hide=%ZZ",
  "custom_title=" + "x".repeat(32768),
  '{"username":["dev"]}',
  "__proto__=x",
  "toString=x",
  '{"constructor":1}',
  '{"a":{"b":1}}',
])("opciones inválidas %#", (text) => {
  expect(() => parseOptions(text)).toThrow();
});
test("no acepta un usuario ausente", () =>
  expect(() => validateQuery("stats", {}, undefined)).toThrow());
test.each([
  "README.md",
  "/tmp/x.svg",
  "C:\\x.svg",
  "../x.svg",
  "nested/../x.svg",
  ".git/x.svg",
  "dir\nx.svg",
  "x.svg/",
  "x.SVG.md",
])("ruta inválida %s", (file) => {
  expect(() => relativeSvg(file)).toThrow();
});
const svg = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg"><g data-testid="main-card-body">${body}</g></svg>`;
test.each([
  "",
  null,
  "<svg>",
  "<html/>",
  svg("<script/>"),
  svg("<foreignObject/>"),
  svg('<text onclick="x"/>'),
  svg('<text data-testid="message"/>'),
  svg('<rect fill="url(https://example.org)"/>'),
  svg("<style>@import 'x'</style>"),
  "<!DOCTYPE svg>" + svg(""),
])("rechaza respuestas inválidas o activas %s", (input) => {
  expect(() => validateSvg(input)).toThrow();
});
test("respeta el código HTTP", () =>
  expect(() => validateSvg(svg("ok"), 503)).toThrow());

test("admite listas de proyectos en ambas tarjetas de estadísticas", () => {
  for (const card of ["stats", "top-langs"]) {
    const query = parseOptions(
      '{"include_repo":["uno","dos"],"min_stars":1,"exclude_archived":true}',
    );
    expect(query.include_repo).toBe("uno,dos");
    validateQuery(card, query, "dev");
    expect(() => validateQuery(card, { min_stars: "-1" }, "dev")).toThrow();
  }
});
