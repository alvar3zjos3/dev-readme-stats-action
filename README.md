# Dev Readme Stats Action

Genera tarjetas SVG de GitHub y WakaTime. La Action deja los archivos en el espacio de trabajo. El flujo que la invoca decide si publica un artefacto o abre un PR. El README del perfil se mantiene a mano.

## Ejemplo mínimo

El ejemplo usa el commit de [v0.4.0](https://github.com/alvar3zjos3/dev-readme-stats-action/releases/tag/v0.4.0), la primera versión con generación por lotes. Al actualizar, revisa el cambio de SHA y el [historial](CHANGELOG.md).

```yaml
name: Generar tarjeta
on: workflow_dispatch
permissions:
  contents: read
jobs:
  tarjeta:
    runs-on: ubuntu-latest
    steps:
      - id: tarjeta
        uses: alvar3zjos3/dev-readme-stats-action@b9a65c8a7ca9ccc20749b98c41139e07e474cab3
        with:
          card: stats
          options: username=${{ github.repository_owner }}&theme=default
          token: ${{ secrets.STATS_TOKEN || github.token }}
      - uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
        with:
          name: estadisticas
          path: ${{ steps.tarjeta.outputs.path }}
          if-no-files-found: error
```

Una vez que hayas guardado ese archivo en el repositorio, añade `![Estadísticas](./profile/stats.svg)`. El [consumidor](https://github.com/alvar3zjos3/dev-readme-stats/blob/master/.github/workflows/update-stats.yml) separa generación y publicación. Solo el trabajo que crea el PR necesita `contents: write` y `pull-requests: write`.

## Contrato

| Entrada | Uso |
| --- | --- |
| `card` | Obligatoria. `stats`, `top-langs`, `pin`, `wakatime` o `gist`. |
| `options` | Opcional. Query string o un objeto JSON. Solo `hide`, `show` y `exclude_repo` admiten listas JSON o claves repetidas en la URL. Se unen con comas. Se omiten valores nulos. |
| `path` | Opcional. Por defecto `profile/<card>.svg`. Ruta relativa con barras `/`. Cada segmento empieza por letra ASCII, dígito, `_` o `-`. Admite también puntos y espacios interiores. Se rechazan enlaces, rutas absolutas y segmentos ocultos. |
| `token` | Opcional. Por defecto `github.token`. Solo para lecturas de GitHub. WakaTime consulta el perfil público sin esta credencial. |
| `all_themes` | Por defecto `"false"`. Con `"true"` omite `path` y `theme`. Reutiliza en memoria los datos de una tarjeta y genera `profile/themes/<tema>/<card>.svg` por cada tema del motor fijado. |
| `core_version` | Retirada. Cualquier valor no vacío detiene la ejecución. Para cambiar el motor, revisa y actualiza la Action por SHA. |

La única salida, `path`, es la ruta relativa del archivo generado o conservado. En modo por lotes es el directorio `profile/themes`. Solo se publica al finalizar correctamente.

`username` toma por defecto el propietario del repositorio. Usa `repo` además del usuario para `pin`, por ejemplo `{"username":"alvar3zjos3","repo":"dev-readme-stats","show_owner":true}`. Para `gist` se requiere un gist público con `id` hexadecimal. Consulta [opciones y temas](https://github.com/alvar3zjos3/dev-readme-stats#readme). Codifica los valores de la query string o pasa un objeto JSON, sin insertar texto externo en una orden de shell.

### Migración desde v0.4.0

Esta revisión rechaza opciones desconocidas, booleanos distintos de `true` o `false`, listas ambiguas y dominios de WakaTime ajenos a `wakatime.com` y `wakapi.dev`. El límite de `options` es 32 KiB. No combines `commits_year` con `include_all_commits=true`. El año se interpreta en UTC. Sin ninguna de las dos opciones se muestran las contribuciones de los últimos doce meses. La consulta de gists requiere visibilidad pública explícita.

## Permisos y fallos

Empieza con el token del trabajo de lectura. Algunas consultas GraphQL de contribuciones o gists pueden requerir una identidad de usuario. Si GitHub deniega la consulta, configura `STATS_TOKEN` en los secretos del consumidor con lectura limitada a los datos que quieras hacer públicos. Evita permisos de escritura y el acceso a repositorios privados innecesarios. No uses secretos en `options`.

La Action pide `stargazerCount` en lugar de la lista de usuarios que dieron una estrella. La Action rechaza errores de la API aunque lleguen como SVG con HTTP 200. Valida el XML y el cuerpo de todas las tarjetas antes de escribir. Cada archivo cambiado se publica mediante un temporal y un cambio de nombre en el mismo directorio. Un fallo de disco durante un lote puede dejar algunos SVG actualizados. Publica el artefacto únicamente si todos los pasos han terminado correctamente. No se buscan marcadores ni se modifica Markdown.

## Desarrollo y versiones

Action compuesta para Bash, Node.js 26 LTS y pnpm 12.29.0. Se ejecuta `index.js` directamente. La instalación de producción usa `--prod --frozen-lockfile --ignore-scripts` en el directorio de la Action. No hay un `dist/` que reconstruir.

```bash
pnpm install --frozen-lockfile --ignore-scripts
pnpm test
pnpm run typecheck
pnpm run check:release
pnpm run format:check
pnpm run lint:knip
pnpm audit
```

Las pruebas usan el motor real y un transporte local sin secretos. El motor se fija por commit de [dev-readme-stats](https://github.com/alvar3zjos3/dev-readme-stats/commit/136f1aff6fce061cd85709dff24a781fc69cad58) e integridad en `pnpm-lock.yaml`. Para actualizarlo cambia la URL en `package.json`, regenera el lockfile, revisa el SHA y ejecuta ambas suites. pnpm espera siete días para paquetes nuevos. Las excepciones de desarrollo enumeran versiones exactas en `pnpm-workspace.yaml`. No amplíes esas excepciones automáticamente.

Release Please mantiene el changelog y las etiquetas `vX.Y.Z`. Antes de 1.0, señala incompatibilidades con `!` o `BREAKING CHANGE` y aumenta la versión menor. A partir de 1.0 aumenta la mayor. Trata las etiquetas completas como inmutables. Los alias de versión pueden moverse. En consumidores fija el SHA revisado y verifica las actualizaciones de Dependabot con pruebas de contrato.


## Qué comprueba CI

Cada push de rama y cada PR ejecutan Vitest, Knip, TypeScript sin emitir código, formato, auditoría y verificación del manifiesto, el ejemplo de este documento y la integridad del motor. En Ubuntu se ejecuta también la Action compuesta para `pin`, `stats` y `top-langs` contra GitHub con el permiso `contents: read`. El resto de pruebas no necesita acceso a las API externas.

Solo un push válido en `main` que supere los trabajos de CI inicia Release Please. Al integrar el PR de versión se crea la release con sus notas y se actualizan los alias. Por ejemplo, `@v0` y `@v0.4` pueden moverse. `@v0.4.0` identifica una release concreta. Un control semanal de solo lectura compara los alias con la última release estable. Si falla, revisa qué commit y qué etiqueta publicó Release Please antes de corregirlos.
