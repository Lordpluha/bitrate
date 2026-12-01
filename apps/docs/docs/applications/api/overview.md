---
sidebar_position: 1
---

# API Overview

NestJS backend — основа всей платформы.

## Стек

- **NestJS 12** + TypeScript
- **PostgreSQL 16** (+ pgvector) через Prisma ORM
- **Redis** — сессии, BullMQ очереди
- **BullMQ** — фоновая обработка аудио
- **Swagger** — авто-документация на `/swagger`
- **Sentry** — мониторинг ошибок

## Структура модулей

```
apps/api/src/
├── modules/
│   ├── users/             # Пользователи
│   ├── users-auth/        # Auth пользователей (JWT, OAuth, 2FA)
│   ├── me/                # Профиль текущего пользователя
│   ├── friends/           # Друзья и присутствие
│   ├── artists/           # Артисты + подписки
│   ├── artists-auth/      # Auth артистов (JWT, OAuth, 2FA)
│   ├── auth-core/         # Общее ядро auth (OAuth-клиент, cookies)
│   ├── artist-profile/    # Публичный профиль артиста
│   ├── artist-workspace/  # Рабочее пространство артиста
│   ├── releases/          # Релизы, дашборд и аналитика артиста
│   ├── promotion/         # AI-продвижение (ADR-0074, ADR-0076)
│   ├── tracks/            # Треки, стриминг, like
│   ├── albums/            # Альбомы, like
│   ├── playlists/         # Плейлисты, управление треками
│   ├── search/            # Full-text поиск
│   ├── discovery/         # Подборки и витрина
│   ├── recommendations/   # Рекомендации, события прослушиваний
│   ├── history/           # История прослушиваний
│   ├── notifications/     # Уведомления (очередь BullMQ)
│   ├── support/           # Ассистент поддержки (чат, inbox, Telegram)
│   ├── moderation/        # Модерация контента
│   ├── admin/             # Операторский API (main.admin.js)
│   ├── admin-auth/        # Auth операторов
│   ├── app-boot/          # Интеграционный тест загрузки приложения
│   └── tokens/            # JWT токены
├── infra/
│   ├── prisma/            # PrismaService + геттеры моделей
│   ├── mail/              # SMTP (сброс пароля)
│   └── seeds/             # Сидинг БД
└── common/
    ├── config/            # Типизированный ConfigService
    ├── filters/           # HttpExceptionFilter + Sentry
    └── middleware/        # PathTraversalMiddleware
```

## Быстрый старт

```bash
# Инфраструктура
docker compose -f infra/docker-compose.dev.yaml up -d

# Миграции + сидинг
pnpm --filter @bitrate/api db:migration:start
pnpm --filter @bitrate/api db:seed

# Dev-сервер
pnpm --filter @bitrate/api start:dev
```

API доступен на `http://localhost:3000`, Swagger — на `http://localhost:3000/swagger`.

## Версионирование

Все маршруты имеют префикс `/api/v1/`. Версия передаётся через URI.

```
http://localhost:3000/api/v1/tracks
http://localhost:3000/api/v1/artists
```

## Аутентификация

Используются **HttpOnly cookies** с JWT-токенами. Два независимых auth-потока:

- `users-auth` — для слушателей (`/api/v1/users/auth/*`)
- `artists-auth` — для артистов (`/api/v1/artists/auth/*`)

Подробнее: [Authentication](./authentication)

## Статические файлы

Публичные изображения раздаются по пути `/static/<папка>/<файл>` (вне префикса `/api`).
Файлов на диске API нет: загрузки и сиды лежат в S3-совместимом объектном хранилище (Cloudflare R2 в проде,
ADR-0072; SeaweedFS локально, ADR-0050),
а `StaticAssetsController` читает объект через `STORAGE_SERVICE` и отдаёт его с
`Cache-Control: public, max-age=31536000, immutable`. Само хранилище наружу не публикуется,
доступны только ключи вида `<папка>/<файл>` из списка:

```
tracks/covers/     # Обложки треков
albums/covers/     # Обложки альбомов
playlists/covers/  # Обложки плейлистов
artists/avatars/   # Аватары артистов
artists/backgrounds/
users/avatars/     # Аватары пользователей
```

## Обработка ошибок

Глобальный `HttpExceptionFilter` форматирует все ошибки в единый формат и отправляет их в Sentry:

```json
{
  "statusCode": 404,
  "error": "Not Found",
  "message": "Track not found",
  "timestamp": "2026-06-21T10:00:00.000Z",
  "path": "/api/v1/tracks/unknown-id"
}
```

## Модули — справочник

| Модуль | Маршрут | Описание |
|---|---|---|
| users-auth | `/api/v1/users/auth` | Регистрация, вход, OAuth, 2FA, сброс пароля |
| artists-auth | `/api/v1/artists/auth` | То же для артистов |
| users | `/api/v1/users` | Профиль пользователя |
| artists | `/api/v1/artists` | Страницы артистов, подписки |
| tracks | `/api/v1/tracks` | Загрузка, CMAF/Range-стриминг (единственный формат, ADR-0065), like |
| albums | `/api/v1/albums` | Альбомы, like |
| playlists | `/api/v1/playlists` | Плейлисты, треки в плейлисте |
| search | `/api/v1/search` | Full-text поиск |
| history | `/api/v1/history` | История прослушиваний |
