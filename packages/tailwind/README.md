# @bitrate/tailwind

The Bitrate design tokens as hand-written Tailwind CSS v4 `@theme` layers, shared by every web app and by `@bitrate/ui-react`. The package is CSS only: no JavaScript, no generator, no `tailwind.config.js` and no `tokens.json`. See [ADR-0023](../../apps/docs/docs/architecture/0023-tokens-into-ui-react.md) and [ADR-0047](../../apps/docs/docs/architecture/0047-tailwind-tokens-into-own-package.md). It is a private workspace package.

## Usage

```css
@import "tailwindcss";
@import "@bitrate/tailwind/themes.css";
```

The package has a single export, `@bitrate/tailwind/themes.css`. It imports `palette.css`, `typography.css`, `layout.css`, `animations.css`, then `themes/base.css`, `themes/global/*` and `themes/components/*`, and finally `forced-colors.css`.

It also declares the `light` and `dim` custom variants. Dark is the default theme. Light and Dim are switched on by the `.light` and `.dim` classes on `:root`, and Dim inherits the dark value of every role it does not override.

## Layout

| Path | Owns |
|---|---|
| `src/palette.css` | The one colour palette |
| `src/typography.css`, `src/layout.css`, `src/animations.css` | Type, layout (spacing, radii, shadows, …) and motion tokens |
| `src/themes/base.css` | Base roles (shadcn names) for Dark, `:root.light` and `:root.dim` |
| `src/themes/global/` | Cross-component roles: surfaces, text, status, decorative |
| `src/themes/components/` | Per-component roles (button, input, overlay, avatar, badge, …) |
| `src/forced-colors.css` | Forced-colours (high-contrast) overrides |

Each role is declared in exactly one part-file, and that file carries both the default value and the variant-theme overrides. If a role is missing, add it as a named token in the part-file that owns it. Components never use literal colour, spacing, radius or shadow values.

## Consumers

- `@bitrate/ui-react`, `apps/web-player`, `apps/web-artists`, `apps/admin` and `apps/desktop` import `themes.css`.
- `apps/mobile` generates `constants/tokens.gen.ts` from `src/` with `pnpm --filter @bitrate/mobile tokens`. `tokens:check` fails when that file is stale.

## Checks

The package has no scripts of its own. The root tooling lints and formats the CSS with Biome (see `biome.json`). The tokens are exercised by `@bitrate/ui-react`'s Storybook and tests.
