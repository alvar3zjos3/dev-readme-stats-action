import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { load, loadAll } from "js-yaml";
const read = (file) => readFileSync(file, "utf8");
const manifest = JSON.parse(read("package.json"));
const version = manifest.version;
assert.match(version, /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/);
assert.equal(
  JSON.parse(read(".github/.release-please-manifest.json"))["."],
  version,
);
assert(read("CHANGELOG.md").includes(`## [${version}]`));
assert.equal(manifest.main, "index.js");
/** @typedef {{uses?:string,run?:string,id?:string,with?:Record<string,string>}} Step */
const action =
  /** @type {{runs:{using:string,steps:Step[]}, inputs: Record<string,unknown>,outputs:Record<string,unknown>}} */ (
    load(read("action.yml"))
  );
assert.equal(action.runs.using, "composite");
const steps = action.runs.steps;
assert.equal(
  steps.find((s) => s.uses?.startsWith("actions/setup-node@")).with[
    "node-version"
  ],
  manifest.engines.node,
);
assert.equal(
  steps.find((s) => s.id === "generate").run,
  'node "$GITHUB_ACTION_PATH/index.js"',
);
assert.equal(
  read(".nvmrc").trim().split("\n").at(-1) + ".x",
  manifest.engines.node,
);
const url = manifest.dependencies["dev-readme-stats"];
assert.match(
  url,
  /^https:\/\/codeload\.github\.com\/alvar3zjos3\/dev-readme-stats\/tar\.gz\/[a-f0-9]{40}$/,
);
const documents = loadAll(read("pnpm-lock.yaml"));
const dependencies =
  /** @type {{packages:Record<string,{resolution:{tarball:string,integrity:string}}>}} */ (
    documents.find(
      (doc) =>
        doc &&
        typeof doc === "object" &&
        "packages" in doc &&
        doc.packages &&
        typeof doc.packages === "object" &&
        Object.hasOwn(doc.packages, `dev-readme-stats@${url}`),
    )
  );
const locked = dependencies.packages[`dev-readme-stats@${url}`].resolution;
assert.equal(locked.tarball, url);
assert.match(locked.integrity, /^sha512-[\w+/]{86}==$/);
const docs = read("README.md");
assert.doesNotMatch(
  docs,
  /dev-readme-stats\/(?:blob\/|raw\/)?master\/profile\/themes\//,
  "Las vistas previas deben enlazar a la API, no a SVG retirados.",
);
assert(
  docs.includes(url.split("/").at(-1)),
  "El enlace al motor está desactualizado.",
);
for (const key of [
  ...Object.keys(action.inputs),
  ...Object.keys(action.outputs),
]) {
  assert(docs.includes("`" + key + "`"), `Falta documentar ${key}`);
}
const yamlExamples = [...docs.matchAll(/^```yaml\n([\s\S]*?)^```$/gm)].map(
  ([, block]) => load(block),
);
assert.equal(yamlExamples.length, 2);
const example =
  /** @type {{jobs:{tarjeta:{steps:Step[]}},permissions:{contents:string}}} */ (
    yamlExamples[0]
  );
const [invocation, upload] = example.jobs.tarjeta.steps;
const [batch] = /** @type {Step[]} */ (yamlExamples[1]);
assert.deepEqual(example.permissions, { contents: "read" });
assert.match(
  invocation.uses,
  /^alvar3zjos3\/dev-readme-stats-action@[a-f0-9]{40}$/,
);
assert.equal(batch.uses, invocation.uses);
assert.match(upload.uses, /^actions\/upload-artifact@[a-f0-9]{40}$/);
assert.equal(upload.with.path, "${{ steps.tarjeta.outputs.path }}");
for (const step of [invocation, batch]) {
  assert.equal(step.id, "tarjeta");
  for (const key of Object.keys(step.with)) {
    assert(Object.hasOwn(action.inputs, key), `Entrada desconocida: ${key}`);
  }
}
assert.equal(invocation.with.path, "profile/stats.svg");
assert(docs.includes(`](./${invocation.with.path})`));
assert.equal(batch.with.all_themes, "true");
assert(!Object.hasOwn(batch.with, "path"));
for (const file of [
  "action.yml",
  ".github/actions/install-dependencies/action.yml",
  ...readdirSync(".github/workflows")
    .filter((file) => /\.ya?ml$/.test(file))
    .map((file) => `.github/workflows/${file}`),
]) {
  for (const [, ref] of read(file).matchAll(
    /^\s*(?:-\s*)?uses:\s+([^\s#]+)/gm,
  )) {
    assert(
      ref.startsWith("./") || /@[a-f0-9]{40}$/.test(ref),
      `Referencia sin fijar en ${file}`,
    );
  }
}
console.log(`Metadatos de v${version}, motor y contrato verificados.`);
