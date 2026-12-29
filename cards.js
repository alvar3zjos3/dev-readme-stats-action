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
import { validOptions } from "dev-readme-stats";

const listOptions = new Set(["hide", "show", "include_repo", "exclude_repo"]);

export class CardError extends Error {}

export function parseOptions(input) {
  const value = input.trim();
  if (Buffer.byteLength(value) > 32768)
    throw new CardError("options supera 32 KiB.");
  const options = Object.create(null);
  let entries;
  if (value.startsWith("{")) {
    try {
      entries = Object.entries(JSON.parse(value));
    } catch {
      throw new CardError("JSON no válido en options.");
    }
  } else {
    try {
      decodeURIComponent(value);
    } catch {
      throw new CardError("Codificación URL no válida.");
    }
    entries = new URLSearchParams(value);
  }
  for (const [key, raw] of entries) {
    if (!/^[a-z][a-z0-9_]*$/i.test(key) || key in Object.prototype) {
      throw new CardError("Clave de opción no válida.");
    }
    if (
      !listOptions.has(key) &&
      (Array.isArray(raw) || Object.hasOwn(options, key))
    ) {
      throw new CardError(
        "Solo hide, show, include_repo y exclude_repo admiten listas o valores repetidos.",
      );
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
  if (!validOptions(card, query))
    throw new CardError("Opciones no válidas para la tarjeta.");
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
async function destination(workspace, file, svg) {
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
  return dest;
}

// Comprueba el lote entero antes de sustituir el primer archivo. Un fallo de
// escritura en el disco tampoco modifica los originales durante la preparación.
export async function publishBatch(workspace, files) {
  const pending = new Map();
  try {
    for (const [file, svg] of files) {
      const dest = await destination(workspace, file, svg);
      if (!dest) continue;
      const tmp = path.join(path.dirname(dest), `.card-${randomUUID()}.tmp`);
      pending.set(tmp, dest);
      await writeFile(tmp, svg, { flag: "wx", mode: 0o644 });
    }
    for (const [tmp, dest] of pending) await rename(tmp, dest);
    return pending.size;
  } finally {
    for (const tmp of pending.keys()) await rm(tmp, { force: true });
  }
}
