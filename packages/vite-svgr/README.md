# @bitrate/vite-svgr

A Vite plugin that runs [`@bitrate/svgr`](../svgr/README.md) inside the Vite pipeline. SVG sources are compiled to React components when a build starts and again whenever an SVG changes. This is a private workspace package and needs Vite 5 or later. Today `packages/ui-react` uses it, in both `vite.config.ts` and `vitest.config.ts`.

## Usage

```ts
// vite.config.ts
import { svgrPlugin } from '@bitrate/vite-svgr'

export default defineConfig({
  plugins: [
    svgrPlugin({
      input: './icons',                                // SVG directory
      output: './src/icons/generated',                 // generated components
      variables: ['primaryColor', 'secondaryColor'],   // optional, for multicolour icons
    }),
  ],
})
```

## Options

| Option | Type | Description |
|---|---|---|
| `input` | `string` | SVG source directory: `@scope/pkg/subpath`, relative to `cwd`, or absolute |
| `output` | `string` | Directory for the generated components. It is cleaned before each run and may also be an `@scope/pkg/subpath` |
| `variables` | `string[]` | Colour variable names for multicolour icons. Default `[]` |

## Behaviour

- **Build:** components are generated once in `buildStart`, before any module transforms.
- **Watch mode:** components are regenerated when an `.svg` under `input` changes. Other file changes do not trigger a run.
- **Dev server:** the plugin watches the input directory, regenerates, and sends a full reload.

The plugin is registered as `bitrate-vite-svgr`. Its only export is `svgrPlugin(options: SvgrPluginOptions): Plugin`, with types in `src/index.d.mts`.

## Tests

`pnpm --filter @bitrate/vite-svgr test` is a placeholder that prints `No tests`. The conversion logic and its tests live in `@bitrate/svgr`.
