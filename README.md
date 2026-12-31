<div align="center">
  <br />
  <a href="https://github.com/alvar3zjos3/dev-readme-stats"><img src="https://raw.githubusercontent.com/alvar3zjos3/dev-readme-stats/master/icono%20dev%20readme%20stats.svg" width="130" alt="Logotipo de Dev Readme Stats" /></a>
  <h1>Dev Readme Stats Action</h1>
  <p>Genera tarjetas SVG de GitHub y WakaTime para tu perfil con GitHub Actions.</p>
  <p>
    <a href="https://github.com/alvar3zjos3/dev-readme-stats-action/actions/workflows/ci.yml"><img alt="Pruebas" src="https://github.com/alvar3zjos3/dev-readme-stats-action/actions/workflows/ci.yml/badge.svg" /></a>
    <a href="https://github.com/alvar3zjos3/dev-readme-stats-action/releases/latest"><img alt="Última versión publicada" src="https://img.shields.io/github/v/release/alvar3zjos3/dev-readme-stats-action" /></a>
    <a href="LICENSE"><img alt="Licencia MIT" src="https://img.shields.io/github/license/alvar3zjos3/dev-readme-stats-action" /></a>
  </p>
  <p>
    <a href="#inicio-rápido">Inicio rápido</a> ·
    <a href="#tarjetas-disponibles">Tarjetas</a> ·
    <a href="#temas-disponibles">Temas</a> ·
    <a href="#entradas-inputs">Entradas</a> ·
    <a href="#salidas-outputs">Salidas</a> ·
    <a href="CHANGELOG.md">Novedades</a>
  </p>
  <p>
    <a href="https://github.com/alvar3zjos3/dev-readme-stats"><img width="414" alt="Estadísticas de GitHub con el tema tokyonight" src="https://dev-readme-stats.vercel.app/api?username=alvar3zjos3&amp;theme=tokyonight" /></a>
    <a href="https://github.com/alvar3zjos3/dev-readme-stats"><img width="314" alt="Lenguajes principales con el tema tokyonight" src="https://dev-readme-stats.vercel.app/api/top-langs?username=alvar3zjos3&amp;theme=tokyonight" /></a>
  </p>
</div>

Elige una tarjeta, dale el estilo de tu perfil y guarda el resultado en Git. La Action usa el motor de [Dev Readme Stats](https://github.com/alvar3zjos3/dev-readme-stats), con etiquetas en español por defecto. Puedes generar un SVG o recorrer los **276 temas** sin mantener una lista de nombres en tu workflow.

## Inicio rápido

Crea `.github/workflows/tarjeta.yml` en tu repositorio de perfil. El siguiente ejemplo genera tus estadísticas con `layout=panel` y el tema `tokyonight` y las guarda como artefacto descargable.

```yaml
name: Generar mi tarjeta
on: workflow_dispatch

permissions:
  contents: read

jobs:
  tarjeta:
    runs-on: ubuntu-latest
    steps:
      - name: Generar estadísticas
        id: tarjeta
        uses: alvar3zjos3/dev-readme-stats-action@a4f4bb0be224176d76d2298290b3a978010a9f81
        with:
          card: stats
          options: theme=tokyonight&layout=panel
          path: profile/stats.svg
      - name: Guardar el SVG
        uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
        with:
          name: estadisticas
          path: ${{ steps.tarjeta.outputs.path }}
```

1. Guarda el flujo en la rama predeterminada. Abre **Actions → Generar mi tarjeta → Run workflow**.
2. En la ejecución, descarga `estadisticas`. Descomprime el artefacto y guarda `stats.svg` en la carpeta `profile/` de tu repositorio.
3. Añade esta línea al README del perfil y guarda ambos archivos en la misma rama.

```md
![Mis estadísticas de GitHub](./profile/stats.svg)
```

Para actualizar la tarjeta automáticamente, programa el flujo con `schedule`. Este ejemplo sube un artefacto y no escribe en el repositorio. También puedes usar la [URL dinámica de Stats](https://github.com/alvar3zjos3/dev-readme-stats#-inicio-rápido) en el README.

## Tarjetas disponibles

Cambia `card` y `options` en el primer paso. Si cambias de tarjeta, elige otro `path` u omítelo para utilizar el nombre predeterminado.

| Tarjeta | `card` | Ejemplo de `options` |
| --- | --- | --- |
| 📊 Estadísticas de GitHub | `stats` | `theme=radical&layout=portada&show=reviews,prs_merged` |
| Informe de desarrollo | `history` | `username=alvar3zjos3&days=30&layout=tendencia&theme=github_dark` |
| 🗣 Lenguajes principales | `top-langs` | `theme=tokyonight&layout=atlas` |
| ⏱ Actividad de WakaTime | `wakatime` | `username=alvar3zjos3&layout=ciclos&display_format=percent` |
| 📌 Repositorio público | `pin` | `username=alvar3zjos3&repo=dev-readme-stats&show_owner=true&layout=ficha` |
| 📝 Gist público | `gist` | `id=372cef55fd897b31909fdeb3a7262758&theme=synthwave&layout=editor` |

Si omites `username`, se utiliza el propietario del repositorio. Para WakaTime indica tu usuario del servicio si es diferente. Los gists se identifican con el ID hexadecimal.

El commit fijado en los ejemplos incorpora el motor de Stats v1.7.0. Para el informe de desarrollo, elige `layout=tendencia` o `layout=barras`. Usa `days` de 1 a 365 y una fecha final opcional `end_date=AAAA-MM-DD`. Por defecto se comparan los últimos 30 días completos en UTC con los 30 anteriores. Añade `compare_user` para comparar dos cuentas en las mismas fechas. Cada fila compara los totales de commits, PR creados, revisiones de PR o incidencias creadas. La línea representa la media diaria por tramo de A. Las barras muestran A arriba y B debajo. La visibilidad depende de los permisos de la credencial.

Para estadísticas puedes elegir `panel` o `portada`. Añade `disable_animations=true` para generar un SVG estático. Estos diseños requieren el commit indicado y no están en la etiqueta v0.5.2.

### Cambiar de idioma

El español es el idioma predeterminado. Puedes omitir `locale` o indicar `locale=es` explícitamente. Para mostrar la tarjeta en inglés, usa `options: theme=tokyonight&locale=en`. Consulta los [idiomas disponibles](https://github.com/alvar3zjos3/dev-readme-stats#idiomas-disponibles).

## Temas disponibles

Prueba `theme=white` para un fondo claro, `theme=default` para uno oscuro o `theme=transparent` para dejar ver el fondo de tu perfil.

| `radical` | `dracula` | `gruvbox` |
| :---: | :---: | :---: |
| ![Pin en radical](https://dev-readme-stats.vercel.app/api/pin?username=alvar3zjos3&repo=dev-readme-stats&show_owner=true&theme=radical) | ![Pin en dracula](https://dev-readme-stats.vercel.app/api/pin?username=alvar3zjos3&repo=dev-readme-stats&show_owner=true&theme=dracula) | ![Pin en gruvbox](https://dev-readme-stats.vercel.app/api/pin?username=alvar3zjos3&repo=dev-readme-stats&show_owner=true&theme=gruvbox) |

[🎨 Ver la galería completa](https://github.com/alvar3zjos3/dev-readme-stats/blob/master/themes/README.md) · [Personalizar colores, idioma y diseño](https://github.com/alvar3zjos3/dev-readme-stats#opciones)

### Generar todos los temas de una tarjeta

Sustituye el primer paso del ejemplo por este bloque. Conserva el paso que guarda el artefacto. El mismo `id` permite que el segundo paso encuentre el directorio resultante.

```yaml
- name: Generar todos los temas de lenguajes
  id: tarjeta
  uses: alvar3zjos3/dev-readme-stats-action@a4f4bb0be224176d76d2298290b3a978010a9f81
  with:
    card: top-langs
    options: '{"layout":"compact","hide":["html","css"]}'
    all_themes: "true"
```

El resultado incluye rutas como `profile/themes/radical/top-langs.svg`. El motor reutiliza los datos durante la ejecución. Para generar otro tipo de tarjeta añade otra invocación con un `id` diferente.

---

## Entradas (Inputs)

| Entrada | Uso |
| --- | --- |
| `card` | Obligatoria. `stats`, `history`, `top-langs`, `pin`, `wakatime` o `gist`. |
| `options` | Opcional. Query string o un objeto JSON. Solo `hide`, `show`, `include_repo` y `exclude_repo` admiten listas JSON o claves repetidas en la URL. Se unen con comas. Se omiten valores nulos. |
| `path` | Opcional. Por defecto `profile/<card>.svg`. Ruta relativa con barras `/`. Cada segmento empieza por letra ASCII, dígito, `_` o `-`. Admite también puntos y espacios interiores. Se rechazan enlaces, rutas absolutas y segmentos ocultos. |
| `token` | Opcional. Por defecto `github.token`. Solo para lecturas de GitHub. WakaTime consulta el perfil público sin esta credencial. |
| `all_themes` | Por defecto `"false"`. Con `"true"` omite `path` y `theme`. Reutiliza en memoria los datos de una tarjeta y genera `profile/themes/<tema>/<card>.svg` por cada tema del motor fijado. |
| `core_version` | Retirada. Cualquier valor no vacío detiene la ejecución. Para cambiar el motor, revisa y actualiza la Action por SHA. |

## Salidas (Outputs)

La única salida, `path`, es la ruta relativa del archivo generado o conservado. En modo por lotes es el directorio `profile/themes`. Solo se publica al finalizar correctamente.

El paso de generación se limita al espacio de trabajo. El flujo que lo invoca decide si conservar el artefacto o crear un PR. El texto y las secciones de tu README se mantienen a mano.

### Migración desde v0.4.0

Esta revisión rechaza opciones desconocidas, booleanos distintos de `true` o `false`, listas ambiguas y dominios de WakaTime ajenos a `wakatime.com` y `wakapi.dev`. El límite de `options` es 32 KiB. No combines `commits_year` con `include_all_commits=true`. El año se interpreta en UTC. Sin ninguna de las dos opciones se muestran las contribuciones de los últimos doce meses. La consulta de gists requiere visibilidad pública explícita.

## Permisos y fallos

Empieza con el token del trabajo de lectura. Algunas consultas GraphQL de contribuciones o gists pueden requerir una identidad de usuario. Si GitHub deniega la consulta, configura `STATS_TOKEN` en los secretos del consumidor con lectura limitada a los datos que quieras hacer públicos. Evita permisos de escritura y el acceso a repositorios privados innecesarios. No uses secretos en `options`.

La Action pide `stargazerCount` en lugar de la lista de usuarios que dieron una estrella. La Action rechaza errores de la API aunque lleguen como SVG con HTTP 200. Valida el XML y el cuerpo de todas las tarjetas antes de escribir. Cada archivo cambiado se publica mediante un temporal y un cambio de nombre en el mismo directorio. Un fallo de disco durante un lote puede dejar algunos SVG actualizados. Publica el artefacto únicamente si todos los pasos han terminado correctamente. No se buscan marcadores ni se modifica Markdown.

## Versiones y compatibilidad

Los ejemplos usan el [commit compatible con Stats v1.7.0](https://github.com/alvar3zjos3/dev-readme-stats-action/commit/a4f4bb0be224176d76d2298290b3a978010a9f81). Consulta la [última release publicada](https://github.com/alvar3zjos3/dev-readme-stats-action/releases/latest) antes de actualizar la referencia. Las vistas previas del README se cargan desde la API pública. La Action genera tus archivos directamente con el motor instalado, sin depender de Vercel.

<details>
<summary>🛠 Desarrollo, pruebas y publicación</summary>

Action compuesta para Bash, Node.js 26 LTS y pnpm 12.30.1. Se ejecuta `index.js` directamente. La instalación de producción usa `--prod --frozen-lockfile --ignore-scripts` en el directorio de la Action. No hay un `dist/` que reconstruir.

```bash
pnpm install --frozen-lockfile --ignore-scripts
pnpm test
pnpm run typecheck
pnpm run check:release
pnpm run format:check
pnpm run lint:knip
pnpm audit
```

Las pruebas locales usan el motor real y un transporte simulado sin secretos. El motor se fija por commit de [dev-readme-stats](https://github.com/alvar3zjos3/dev-readme-stats/commit/215f16cacfe255662f43ef23bfa51c8e37125172) e integridad en `pnpm-lock.yaml`. Para actualizarlo cambia la URL en `package.json`, regenera el lockfile, revisa el SHA y ejecuta ambas suites. pnpm espera siete días para paquetes nuevos. Las excepciones de desarrollo enumeran versiones exactas en `pnpm-workspace.yaml`. No amplíes esas excepciones automáticamente.

Release Please mantiene el changelog y las etiquetas `vX.Y.Z`. Antes de 1.0, señala incompatibilidades con `!` o `BREAKING CHANGE` y aumenta la versión menor. A partir de 1.0 aumenta la mayor. Trata las etiquetas completas como inmutables. Los alias de versión pueden moverse. En consumidores fija el SHA revisado y verifica las actualizaciones de Dependabot con pruebas de contrato.

### Qué comprueba CI

Cada push de rama y cada PR ejecutan Vitest, Knip, TypeScript sin emitir código, formato, auditoría y verificación del manifiesto, el ejemplo de este documento y la integridad del motor. En Ubuntu se ejecuta también la Action compuesta para `pin`, `stats` y `top-langs` contra GitHub con el permiso `contents: read`. El resto de pruebas no necesita acceso a las API externas.

Solo un push válido en `main` que supere los trabajos de CI inicia Release Please. Al integrar el PR de versión se crea la release con sus notas y se actualizan los alias. Por ejemplo, `@v0` y `@v0.4` pueden moverse. `@v0.4.0` identifica una release concreta. Un control semanal de solo lectura compara los alias con la última release estable. Si falla, revisa qué commit y qué etiqueta publicó Release Please antes de corregirlos.

</details>

[Licencia MIT](LICENSE) · [Historial de cambios](CHANGELOG.md) · [Volver al inicio rápido](#inicio-rápido)
