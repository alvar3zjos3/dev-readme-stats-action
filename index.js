import { realpath } from "node:fs/promises";
import { getInput, info, setFailed, setOutput } from "@actions/core";
import {
  api,
  topLangs,
  pin,
  wakatime,
  gist,
  themes,
  validateSvg,
} from "dev-readme-stats";
import {
  CardError,
  parseOptions,
  publishBatch,
  relativeSvg,
  validateQuery,
} from "./cards.js";

const handlers = { stats: api, "top-langs": topLangs, pin, wakatime, gist };

async function generate() {
  const card = getInput("card").toLowerCase();
  if (!Object.hasOwn(handlers, card))
    throw new CardError("Tipo de tarjeta no soportado.");
  if (getInput("core_version"))
    throw new CardError(
      "core_version ya no instala código externo. Fija el SHA de la Action.",
    );
  const all = getInput("all_themes") || "false";
  if (!["true", "false"].includes(all))
    throw new CardError("all_themes debe ser true o false.");
  const batch = all === "true";
  const query = parseOptions(getInput("options"));
  validateQuery(card, query, process.env.GITHUB_REPOSITORY_OWNER);
  const file = getInput("path");
  if (batch && (file || query.theme))
    throw new CardError("Omite path y theme al generar todos los temas.");
  if (query.theme && !Object.hasOwn(themes, query.theme))
    throw new CardError("Tema desconocido.");
  const workspace = await realpath(
    process.env.GITHUB_WORKSPACE || process.cwd(),
  );
  const output = batch
    ? "profile/themes"
    : relativeSvg(file || `profile/${card}.svg`);
  const targets = batch ? Object.keys(themes) : [query.theme];
  if (!targets.length) throw new CardError("El catálogo de temas está vacío.");

  // Solo compartimos las métricas de esta invocación. No se guardan en disco.
  const cardCache = new Map();
  const files = new Map();
  for (const theme of targets) {
    const target = batch
      ? relativeSvg(`${output}/${theme}/${card}.svg`)
      : output;
    let svg;
    let status = 200;
    const res = {
      setHeader() {},
      status(code) {
        status = code;
        return res;
      },
      send(data) {
        svg = data;
      },
    };
    await handlers[card](
      { query: theme ? { ...query, theme } : query, cardCache },
      res,
    );
    try {
      validateSvg(svg, status);
    } catch {
      throw new CardError(
        "SVG no válido o tarjeta de error. Revisa los datos, el acceso y la cuota de la API.",
      );
    }
    files.set(target, svg);
  }
  const changed = await publishBatch(workspace, files);
  info(`Tarjetas validadas: ${files.size}. Archivos actualizados: ${changed}.`);
  setOutput("path", output);
}

generate().catch((error) => {
  // No imprimir opciones, credenciales, cabeceras ni cuerpos de respuesta.
  setFailed(
    error instanceof CardError
      ? error.message
      : "No se pudo generar o guardar la tarjeta.",
  );
});
