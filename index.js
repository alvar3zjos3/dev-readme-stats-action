import { realpath } from "node:fs/promises";
import { getInput, info, setFailed, setOutput } from "@actions/core";
import {
  api,
  topLangs,
  pin,
  wakatime,
  gist,
  history,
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

const handlers = {
  stats: api,
  "top-langs": topLangs,
  pin,
  wakatime,
  gist,
  history,
};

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
      // Los mensajes de la API pueden incluir datos privados. Solo informar
      // de categorías conocidas, nunca del cuerpo recibido.
      if (typeof svg === "string" && svg.includes('data-card-error="true"')) {
        if (svg.includes("Repositorio no encontrado"))
          throw new CardError(
            "GitHub no devolvió un repositorio público accesible.",
          );
        if (svg.includes("No se pudo consultar GitHub"))
          throw new CardError(
            "No se pudo consultar GitHub. Verifica la conexión y los permisos de lectura.",
          );
        if (svg.includes("Error HTTP de GitHub"))
          throw new CardError("GitHub rechazó la consulta HTTP.");
        if (svg.includes("No se encontraron tokens"))
          throw new CardError("La consulta requiere un token de lectura.");
        throw new CardError(
          "El motor devolvió una tarjeta de error. Revisa la cuota, las opciones y los permisos.",
        );
      }
      throw new CardError("El SVG no supera la validación del documento.");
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
