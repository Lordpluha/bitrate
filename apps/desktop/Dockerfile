# Multi-stage Dockerfile для Desktop (Tauri)
# Используется в основном для CI/CD и кросс-компиляции

# Stage 1: Base
FROM node:26-alpine AS base
RUN npm install -g pnpm@12.26.0
WORKDIR /app

# Stage 2: Dependencies (Node.js)
FROM base AS node-dependencies
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY patches ./patches
COPY scripts ./scripts
COPY apps/desktop/package.json ./apps/desktop/
# pnpm's frozen-lockfile check validates every workspace importer in pnpm-lock.yaml has a
# package.json on disk, not just the ones this app depends on — so every workspace member's
# package.json has to be copied here, even packages this image never installs code from.
COPY apps/admin/package.json ./apps/admin/
COPY apps/api/package.json ./apps/api/
COPY apps/docs/package.json ./apps/docs/
COPY apps/mobile/package.json ./apps/mobile/
COPY apps/support-chat/package.json ./apps/support-chat/
COPY apps/web-artists/package.json ./apps/web-artists/
COPY apps/web-player/package.json ./apps/web-player/
COPY packages/contracts/package.json ./packages/contracts/
COPY packages/converter/package.json ./packages/converter/
COPY packages/ncs-parser/package.json ./packages/ncs-parser/
COPY packages/player/package.json ./packages/player/
COPY packages/support-core/package.json ./packages/support-core/
COPY packages/svgr/package.json ./packages/svgr/
COPY packages/tailwind/package.json ./packages/tailwind/
COPY packages/ui-react/package.json ./packages/ui-react/
COPY packages/vite-svgr/package.json ./packages/vite-svgr/
COPY turbo.json ./
# npm_token reads the @lordpluha packages: GitHub Packages wants a token even for public ones. The
# file goes away in the same step, so the token never lands in an image layer.
RUN --mount=type=secret,id=npm_token,env=NPM_TOKEN \
    npm config set //npm.pkg.github.com/:_authToken "$NPM_TOKEN" --location=user \
    && SKIP_GRAPHIFY_INSTALL=1 SKIP_RTK_INSTALL=1 pnpm install --frozen-lockfile \
    && rm -f ~/.npmrc

# Stage 3: Rust Build Environment (для production сборки)
FROM rustlang/rust:nightly-alpine AS rust-builder
RUN apk add --no-cache \
    musl-dev \
    pkgconfig \
    openssl-dev \
    webkit2gtk-dev \
    gtk+3.0-dev \
    libayatana-appindicator-dev \
    librsvg-dev \
    curl \
    wget \
    file

# Установка Tauri CLI
RUN cargo install tauri-cli

WORKDIR /app

# Копирование исходников
COPY --from=node-dependencies /app/node_modules ./node_modules
COPY . .

# Сборка приложения
WORKDIR /app/apps/desktop
RUN pnpm run build

# Stage 4: Development (только веб-сервер для разработки UI)
FROM base AS development
COPY --from=node-dependencies /app/node_modules ./node_modules
COPY . .

EXPOSE 1420
WORKDIR /app/apps/desktop
CMD ["pnpm", "run", "dev"]

# Stage 5: CI/CD Build (для автоматической сборки)
FROM rustlang/rust:nightly-slim AS ci-build

# Установка зависимостей для разных платформ
RUN apt-get update && apt-get install -y \
    libwebkit2gtk-4.1-dev \
    build-essential \
    curl \
    wget \
    file \
    libxdo-dev \
    libssl-dev \
    libayatana-appindicator3-dev \
    librsvg2-dev \
    xdg-utils \
    && rm -rf /var/lib/apt/lists/*

# Установка Node.js
RUN curl -fsSL https://deb.nodesource.com/setup_22.x | bash - \
    && apt-get install -y nodejs

# Установка pnpm
RUN corepack enable && corepack prepare pnpm@12.26.0 --activate

# Установка Tauri CLI
RUN cargo install tauri-cli

WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY patches ./patches
COPY scripts ./scripts
COPY apps/desktop/package.json ./apps/desktop/
# npm_token reads the @lordpluha packages: GitHub Packages wants a token even for public ones. The
# file goes away in the same step, so the token never lands in an image layer.
RUN --mount=type=secret,id=npm_token,env=NPM_TOKEN \
    npm config set //npm.pkg.github.com/:_authToken "$NPM_TOKEN" --location=user \
    && SKIP_GRAPHIFY_INSTALL=1 SKIP_RTK_INSTALL=1 pnpm install --frozen-lockfile \
    && rm -f ~/.npmrc

COPY . .

# Сборка
WORKDIR /app/apps/desktop
RUN rm -f src-tauri/Cargo.lock && pnpm run tauri build

# Артефакты будут в src-tauri/target/release/bundle/
CMD ["sh"]
