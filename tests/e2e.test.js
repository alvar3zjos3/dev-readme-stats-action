import { validateSvg } from "dev-readme-stats";
import { load } from "js-yaml";
import { parseOptions, validateQuery } from "../cards.js";
import { spawnSync } from "node:child_process";
import {
  mkdtempSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
  symlinkSync,
  linkSync,
  existsSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { themes } from "dev-readme-stats";

let workspace;
const dir = import.meta.dirname;
const original = Buffer.from("\uFEFF# Mi perfil 🚀\r\nSin marcadores\r\n");
const file = (name) => path.join(workspace, name);
const read = (name) => readFileSync(file(name), "utf8");

beforeEach(() => {
  workspace = mkdtempSync(path.join(os.tmpdir(), "card test "));
  writeFileSync(file("README.md"), original);
  writeFileSync(file("output"), "");
});

afterEach(() => {
  try {
    expect(readFileSync(file("README.md"))).toEqual(original);
  } finally {
    rmSync(workspace, { recursive: true, force: true });
  }
});

function run(inputs = {}, success = true) {
  const result = spawnSync(
    process.execPath,
    ["--import", path.join(dir, "mock-http.js"), path.join(dir, "../index.js")],
    {
      cwd: workspace,
      encoding: "utf8",
      timeout: 15000,
      env: {
        GITHUB_ACTIONS: "true",
        GITHUB_WORKSPACE: workspace,
        GITHUB_REPOSITORY_OWNER: "dev",
        GITHUB_OUTPUT: file("output"),
        MOCK_LOG: file("requests"),
        PAT_1: "secret-canary",
        INPUT_CARD: "stats",
        ...inputs,
      },
    },
  );
  expect(result.error).toBeUndefined();
  expect(result.stdout + result.stderr).not.toContain("secret-canary");
  expect(result.status, result.stdout + result.stderr).toBe(success ? 0 : 1);
  if (!success) expect(read("output")).toBe("");
}

describe("Contrato con el motor y GitHub Actions", () => {
  test("los ejemplos YAML y las cinco opciones del README funcionan con el motor instalado", () => {
    const docs = readFileSync(path.join(dir, "../README.md"), "utf8");
    const [workflow, batch] = [
      ...docs.matchAll(/^```yaml\n([\s\S]*?)^```$/gm),
    ].map(([, block]) => load(block));
    const { with: single } = workflow.jobs.tarjeta.steps[0];
    run({
      INPUT_CARD: single.card,
      INPUT_OPTIONS: single.options,
      INPUT_PATH: single.path,
    });
    validateSvg(read(single.path));
    const { with: all } = batch[0];
    run({
      INPUT_CARD: all.card,
      INPUT_OPTIONS: all.options,
      INPUT_ALL_THEMES: all.all_themes,
    });
    expect(readdirSync(file("profile/themes")).sort()).toEqual(
      Object.keys(themes).sort(),
    );
    validateSvg(read(`profile/themes/radical/${all.card}.svg`));
    const cardsTable = docs
      .split("## Tarjetas disponibles")[1]
      .split("## Temas disponibles")[0];
    const examples = [
      ...cardsTable.matchAll(/^\| [^|]+ \| `([a-z-]+)` \| `([^`]+)` \|$/gm),
    ];
    expect(examples.map(([, card]) => card).sort()).toEqual([
      "gist",
      "history",
      "pin",
      "stats",
      "top-langs",
      "wakatime",
    ]);
    for (const [, card, options] of examples) {
      const query = parseOptions(options);
      validateQuery(card, query, "dev");
      if (query.theme) expect(Object.hasOwn(themes, query.theme)).toBe(true);
    }
  }, 30000);

  test.each([
    ["history", "tendencia", "username=dev&days=30"],
    ["history", "barras", "username=dev&compare_user=octocat&days=7"],
    ["stats", "panel", "username=dev"],
    ["stats", "portada", "username=dev"],
    ["pin", "ficha", "repo=dev-readme-stats"],
    ["gist", "editor", "id=abcd"],
    ["top-langs", "atlas", "username=dev"],
    ["wakatime", "ciclos", "username=dev"],
  ])("genera %s con el diseño %s y sin movimiento", (card, layout, options) => {
    run({
      INPUT_CARD: card,
      INPUT_OPTIONS: options + "&layout=" + layout + "&disable_animations=true",
    });
    const svg = read(`profile/${card}.svg`);
    validateSvg(svg);
    expect(svg).toContain(`data-layout="${layout}"`);
    if (card === "history")
      expect(svg).toContain('data-testid="current-reviews"');
    expect(svg).not.toContain("@keyframes");
    expect(read("requests")).toBe("request\n");
  });
  test.each(["stats", "pin", "top-langs", "wakatime", "gist", "history"])(
    "genera %s para todos los temas con una sola consulta",
    (card) => {
      run({
        INPUT_CARD: card,
        INPUT_ALL_THEMES: "true",
        INPUT_OPTIONS:
          card === "pin"
            ? "repo=dev-readme-stats&show_owner=true"
            : card === "gist"
              ? '{"id":"abcd"}'
              : "username=dev",
      });
      expect(read("requests")).toBe("request\n");
      expect(read("output")).toContain("\nprofile/themes\n");
      for (const theme of Object.keys(themes)) {
        const svg = read(`profile/themes/${theme}/${card}.svg`);
        validateSvg(svg);
        expect(svg).toContain('aria-labelledby="titleId"');
        expect(svg).toMatch(/<title id="titleId">[^<]+<\/title>/);
      }
    },
    30000,
  );

  test("inserta, conserva y actualiza sin modificar el README ni sus bytes", () => {
    const svg = "profile/stats.svg";
    run();
    expect(read("output")).toContain(`\n${svg}\n`);
    const first = read(svg);
    expect(first).toContain("🚀");
    const inode = statSync(file(svg)).ino;
    run();
    expect(read(svg)).toBe(first);
    expect(statSync(file(svg)).ino).toBe(inode);
    run({ INPUT_OPTIONS: '{"theme":"radical","custom_title":"A & B"}' });
    expect(read(svg)).not.toBe(first);
    expect(read(svg)).toContain("A &#38; B");
  }, 15000);

  test.each(["invalid", "timeout", "forbidden"])(
    "preserva el último SVG ante %s",
    (error) => {
      writeFileSync(file("ok.svg"), "previous");
      run({ MOCK_FAILURE: error, INPUT_PATH: "ok.svg" }, false);
      expect(read("ok.svg")).toBe("previous");
    },
  );
  test.each([
    { INPUT_OPTIONS: "show_icons=yes" },
    { INPUT_OPTIONS: "lenguaje=fr" },
    { INPUT_OPTIONS: "include_all_commits=true&commits_year=2022" },
    { INPUT_OPTIONS: "line_height=10px" },
    { INPUT_OPTIONS: "username=dev&username=other" },
    { INPUT_PATH: "README.md" },
    { INPUT_CARD: "constructor" },
    { INPUT_CORE_VERSION: "latest" },
    { INPUT_CARD: "pin" },
    { INPUT_CARD: "gist" },
    { INPUT_OPTIONS: "username=bad%2Fname" },
    { INPUT_OPTIONS: "theme=missing" },
    { INPUT_ALL_THEMES: "true", INPUT_PATH: "ok.svg" },
  ])("rechaza %o antes de consultar la API", (inputs) => {
    run(inputs, false);
    expect(existsSync(file("requests"))).toBe(false);
  });

  test("un enlace en el último tema conserva todo el lote y limpia temporales", () => {
    const names = Object.keys(themes);
    const target = (theme) => file(`profile/themes/${theme}/stats.svg`);
    const first = target(names[0]);
    const last = target(names.at(-1));
    for (const dest of [first, last])
      mkdirSync(path.dirname(dest), { recursive: true });
    writeFileSync(first, "original");
    symlinkSync(file("README.md"), last);
    run({ INPUT_ALL_THEMES: "true" }, false);
    expect(readFileSync(first, "utf8")).toBe("original");
    expect(readdirSync(path.dirname(first))).toEqual(["stats.svg"]);
    expect(existsSync(target(names[1]))).toBe(false);
  }, 30000);
  test("rechaza enlaces a archivos, enlaces duros y directorios enlazados", () => {
    symlinkSync(file("README.md"), file("link.svg"));
    linkSync(file("README.md"), file("hard.svg"));
    symlinkSync(workspace, file("linked"));
    for (const target of ["link.svg", "hard.svg", "linked/next.svg"])
      run({ INPUT_PATH: target }, false);
    expect(existsSync(file("next.svg"))).toBe(false);
  }, 15000);
});
