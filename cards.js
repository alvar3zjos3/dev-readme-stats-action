import { randomUUID } from "node:crypto";
import {
  lstat,
  mkdir,
  readFile,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import { SaxesParser } from "saxes";

export class CardError extends Error {}

export function parseOptions(input) {
  const value = input.trim();
  const options = Object.create(null);
  let entries;
  if (value.startsWith("{")) {
    try {
      entries = Object.entries(JSON.parse(value));
    } catch {
      throw new CardError("JSON no válido en options.");
    }
  } else {
    entries = new URLSearchParams(value);
  }
  for (const [key, raw] of entries) {
    if (!/^[a-z][a-z0-9_]*$/i.test(key) || key in Object.prototype) {
      throw new CardError("Clave de opción no válida.");
    }
    const items = (Array.isArray(raw) ? raw : [raw]).filter(
      (item) => item != null,
    );
    if (!items.length) continue;
    if (items.some((item) => typeof item === "object")) {
      throw new CardError(
        "Las opciones deben ser escalares o listas de escalares.",
      );
    }
    const text = items.join(",");
    options[key] = Object.hasOwn(options, key)
      ? `${options[key]},${text}`
      : text;
  }
  return options;
}

export function validateQuery(card, query, owner) {
  if (card === "gist") {
    if (!/^[a-f0-9]+$/i.test(query.id || "")) {
      throw new CardError("Se requiere un id hexadecimal de gist.");
    }
    return;
  }
  query.username ||= owner;
  const pattern =
    card === "wakatime"
      ? /^[\w.-]+$/
      : /^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i;
  if (
    !query.username ||
    !pattern.test(query.username) ||
    [".", ".."].includes(query.username)
  ) {
    throw new CardError(
      "Se requiere un username válido o el propietario del repositorio.",
    );
  }
  if (
    card === "pin" &&
    (!/^[\w.-]+$/.test(query.repo || "") || [".", ".."].includes(query.repo))
  ) {
    throw new CardError("Se requiere un repo válido para pin.");
  }
}

const elements = new Set([
  "svg",
  "g",
  "defs",
  "mask",
  "linearGradient",
  "stop",
  "rect",
  "path",
  "circle",
  "text",
  "title",
  "desc",
  "style",
  "tspan",
]);
const unsafeCss = /@import|url\s*\((?!#[\w-]+\))|expression\s*\(|\\/i;

// El motor web también devuelve tarjetas de error como HTTP 200.
export function validateSvg(svg, status = 200) {
  const invalid = new CardError(
    "SVG no válido o tarjeta de error. Comprueba los datos, los permisos del token y los límites de la API.",
  );
  if (
    status !== 200 ||
    typeof svg !== "string" ||
    !svg.trim() ||
    svg.length > 2_000_000
  )
    throw invalid;
  const parser = new SaxesParser({ xmlns: true });
  let root = false;
  let body = false;
  let style = false;
  parser.on("doctype", () => {
    throw invalid;
  });
  parser.on("processinginstruction", () => {
    throw invalid;
  });
  parser.on("cdata", () => {
    throw invalid;
  });
  parser.on("opentag", (tag) => {
    if (
      (!root && tag.name !== "svg") ||
      tag.uri !== "http://www.w3.org/2000/svg" ||
      !elements.has(tag.name)
    )
      throw invalid;
    root = true;
    for (const { name, value } of Object.values(tag.attributes)) {
      if (
        /^(on|href$|xlink:|xml:base$|data-card-error$)/i.test(name) ||
        (name === "data-testid" && value === "message") ||
        (["fill", "stroke", "mask", "style"].includes(name) &&
          unsafeCss.test(value)) ||
        (/\b(?:NaN|Infinity)\b/.test(value) && name !== "data-testid")
      )
        throw invalid;
      if (
        tag.name === "g" &&
        name === "data-testid" &&
        value === "main-card-body"
      )
        body = true;
    }
    if (style) throw invalid;
    style = tag.name === "style";
  });
  parser.on("text", (value) => {
    if (style && unsafeCss.test(value)) throw invalid;
  });
  parser.on("closetag", () => {
    style = false;
  });
  try {
    parser.write(svg).close();
  } catch {
    throw invalid;
  }
  if (!body) throw invalid;
}

export function relativeSvg(input) {
  const file = input.replace(/^\.\//, "");
  if (
    !file.endsWith(".svg") ||
    !file.split("/").every((part) => /^[a-z0-9_-][a-z0-9_. -]*$/i.test(part))
  ) {
    throw new CardError(
      "path debe ser un archivo .svg relativo sin segmentos ocultos ni '..'.",
    );
  }
  return file;
}

// Rechazar enlaces antes de crear cada directorio, sin seguir rutas externas.
export async function publishSvg(workspace, file, svg) {
  const parts = relativeSvg(file).split("/");
  const basename = parts.pop();
  let dir = workspace;
  for (const part of parts) {
    dir = path.join(dir, part);
    try {
      await mkdir(dir);
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
    }
    if (!(await lstat(dir)).isDirectory())
      throw new CardError("Directorio de salida no seguro.");
  }
  const dest = path.join(dir, basename);
  const existing = await lstat(dest).catch((error) => {
    if (error.code !== "ENOENT") throw error;
  });
  if (existing) {
    if (!existing.isFile() || existing.nlink !== 1)
      throw new CardError("El destino no es un archivo regular independiente.");
    if (
      existing.size === Buffer.byteLength(svg) &&
      (await readFile(dest, "utf8")) === svg
    )
      return false;
  }
  const tmp = path.join(dir, `.card-${randomUUID()}.tmp`);
  try {
    await writeFile(tmp, svg, { flag: "wx", mode: 0o644 });
    await rename(tmp, dest);
  } finally {
    await rm(tmp, { force: true });
  }
  return true;
}
