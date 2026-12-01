# @bitrate/ui-react

The Bitrate UI kit: React 19 components built on **Base UI** (`@base-ui/react`), styled with **Tailwind CSS v4** utilities and **CVA** variants, and bundled with **Vite**. Storybook runs at <https://ui.bitrate.me>. The design tokens are not in this package. They live in [`@bitrate/tailwind`](../tailwind/README.md).

It is a private workspace package. Add it as a dependency with `"@bitrate/ui-react": "workspace:*"`.

---

## ⚡ Usage

### 1. Tokens and source scanning

The package ships no CSS of its own. In the app's main CSS file, import the tokens and let Tailwind scan the kit's source so its utility classes are generated:

```css
@import "tailwindcss";
@import "@bitrate/tailwind/themes.css";
@source "../node_modules/@bitrate/ui-react/src"; /* path relative to this CSS file */
```

### 2. Use components

```tsx
'use client'

import { Typography, PasswordInput } from '@bitrate/ui-react'

export default function Example() {
  return (
    <div>
      <Typography as='h1' size='heading1'>Hello from UI Kit 👋</Typography>
      <PasswordInput placeholder="Enter your password" />
    </div>
  )
}
```

---

## 📦 Exports

- `@bitrate/ui-react`: components (`src/components/ui/*`), icons and `lib` helpers (`cn`, …). Built to `dist/`.
- `@bitrate/ui-react/src`: the raw TypeScript source, for workspace tooling.

Peer dependencies: `react`/`react-dom` 19, `next-themes`, `embla-carousel(-react)`.

---

## 🧩 Component Examples

| Component            | Import                                        | Usage example |
|----------------------|-----------------------------------------------|---------------|
| `Typography`         | `import { Typography } from '@bitrate/ui-react'`   | `<Typography as='h1' size='heading1'>Hello</Typography>` |
| `PasswordInput`      | `import { PasswordInput } from '@bitrate/ui-react'`| `<PasswordInput placeholder="Password" />` |
| `Form`               | `import { Form } from '@bitrate/ui-react'`         | `<Form {...methods}>...</Form>` |
| `Carousel`           | `import { Carousel } from '@bitrate/ui-react'`     | `<Carousel>...</Carousel>` |

The full list is in Storybook.

---

## 🛠 Development

```bash
pnpm -F @bitrate/ui-react build            # clean + vite build to dist/
pnpm -F @bitrate/ui-react dev              # vite build --watch
pnpm -F @bitrate/ui-react storybook        # http://localhost:6006
pnpm -F @bitrate/ui-react lint             # Biome
pnpm -F @bitrate/ui-react check-types
pnpm -F @bitrate/ui-react test             # Vitest: unit + integration + snapshot
pnpm -F @bitrate/ui-react test:a11y
pnpm -F @bitrate/ui-react test:screenshot  # browser screenshots
```

Conventions: [.claude/skills/ui-react-rules](../../.claude/skills/ui-react-rules/SKILL.md).

---

## 🧩 Technologies

- **React 19**
- **Base UI** (`@base-ui/react`)
- **Tailwind CSS v4** + `class-variance-authority` + `tailwind-merge`
- **shadcn-style** component patterns (not the shadcn/ui runtime)
- **Lucide Icons**
- **Vite** (build) and **Storybook** (docs)

💚 Made for [bitrate](https://github.com/Lordpluha/bitrate)
