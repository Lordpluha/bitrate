---
sidebar_position: 4
---

# Environment Variables

Полный список переменных окружения API. Валидация происходит при старте через Zod (`apps/api/env.schema.ts`) — приложение не запустится с невалидными значениями.

## Адреса API — origin без пути

`NEXT_PUBLIC_API_URL`, `API_BASE_URL` и `API_URL` содержат **только origin**: `https://bitrate.me`,
не `https://bitrate.me/api`. Префикс добавляют сами клиенты — `apps/api` объявляет
`setGlobalPrefix('api')`, и оба fetch-клиента строят путь как `${base}/api/v1/…`.

Указав префикс в переменной, получишь `/api/api/v1/…` и 404 на каждом запросе. Ошибка коварна
тем, что приложение стартует нормально и падает только при обращении к API.

`NEXT_PUBLIC_*` впекаются в бандл при сборке — их изменение требует пересборки приложения,
перезапуска контейнера недостаточно.

## Откуда берётся значение

Три источника, и только три. **Корневого `.env` в репозитории нет** — и заводить его не нужно.

| Что запускается | Откуда значения |
|---|---|
| Деплой и CI | GitHub environment secrets и variables; в шаг они передаются через `env:` |
| Одно приложение нативно (`pnpm dev`) | Собственный `.env` приложения, из его же шаблона в `apps/<app>/` |
| Docker-стеки (`task infra:up`, `task dev:up`) | Значения `:-default`, зашитые в `infra/docker-compose.*.yaml` |

В `docker-compose.dev.yaml` **у каждой** переменной объявлен default, поэтому стек
поднимается на чистом клоне без единого env-файла. Чтобы
переопределить значение, экспортируй его в шелле — переменная окружения выигрывает у default:

```bash
POSTGRES_PORT=5433 task infra:up
```

Именно поэтому `infra:*` и `dev:*` в `Taskfile.yml` не передают `--env-file`: при отсутствующем
файле compose завершается с ошибкой `couldn't find env file`, и этот флаг ломал все `task dev:*`
на свежем клоне.

`docker-compose.prod.yaml` — сознательное исключение по обоим пунктам. Default'ов у него нет ни
у одной переменной (`DOMAIN`, `DATABASE_URL`, `JWT_SECRET`, `POSTGRES_*`, `REDIS_PASSWORD`,
`WEB_HOST`, `NEXT_PUBLIC_*`), и `prod:*` **сохраняет** `--env-file .env`. Противоречия здесь
нет: этот `.env` живёт только на сервере, его пишет `deploy_reusable.yml` из GitHub environment
secrets в `$HOME/bitrate/.env` с правами 600, и запускается всё оттуда же. Это артефакт
деплоя на целевой машине, а не файл репозитория. То, что `config` падает на `DOMAIN` вне
деплоя, — работающая защита, а не баг.

:::warning[Корневой `.env` compose всё равно не прочитает]
При `-f infra/...` директорией проекта становится `infra/`, поэтому compose ищет `infra/.env`
и корневой файл игнорирует полностью. Положенный в корень `.env` — включая созданный шагом
CI — не даёт **ничего**. Для CI задавай значения через `env:` на уровне job или step:
переменная шелла подставляется в `${VAR}` надёжно.
:::

Per-app файлы до контейнера тоже не доходят: ни один сервис в `infra/docker-compose.*.yaml`
не объявляет `env_file`, а `.dockerignore` исключает `.env`, `.env.development` и `.env*.local`
из сборочного контекста.

### Почему у контейнеров явный список, а не `env_file`

Каждый сервис перечисляет свои переменные в `environment:` поимённо. Это дороже в
сопровождении, но список видно при ревью, и в контейнер не утекает ничего лишнего — например,
секреты соседнего приложения.

У этого есть следствие, которое стоит помнить: **переменная, отсутствующая в `environment:`
сервиса, не попадёт в него, даже если она экспортирована в шелле.** Добавляя новую переменную,
её нужно прописать в `environment:` нужного сервиса — вместе с её `:-default`.

### Обязательное и опциональное в compose

Форма записи в `environment:` определяет, что увидит приложение, когда переменная не задана:

| Запись | Задана | Не задана |
|---|---|---|
| `KEY=${KEY}` | значение | **пустая строка** |
| `KEY` (голое имя) | значение из `.env` | не передаётся, в приложении `undefined` |

Разница существенна: Zod-схема пропускает `undefined` для `.optional()`, но пустая строка
провалит `z.url()` и `.min(32)`. Поэтому опциональные переменные (`SMTP_*`, `S3_*`,
`SENTRY_DSN`, `METRICS_TOKEN`, `USER_WEB_HOST`) записаны голыми именами — «опционально»
должно означать «отсутствует», а не «пусто».

## Какое приложение что читает

| Приложение | Валидация | Что читает |
|---|---|---|
| `apps/api` | Zod, `apps/api/env.schema.ts` — падает на старте | 31 переменная схемы + 3 в обход неё |
| `apps/notifications-service` | Zod, `src/config/env.schema.ts` — падает на старте | переменные [своего раздела](#appsnotifications-service) |
| `apps/support-service` | Zod, `src/config/env.schema.ts` — падает на старте | переменные [своего раздела](#appssupport-service) |
| `apps/web-player` | Zod, `apps/web-player/env.schema.ts` — падает на сборке | 6 переменных схемы + 5 сборочных |
| `apps/web-artists` | Zod, `apps/web-artists/env.schema.ts` | 3 переменные схемы + 1 в обход неё |
| `apps/desktop` | нет | только `TAURI_DEV_HOST`, и тот ставит Tauri |
| `apps/mobile` | нет | только `EXPO_OS`, и тот ставит Expo |
| `apps/docs` | нет | ничего |

Дальше — по приложению. «Обязательна» означает: без неё приложение не стартует (API) или не
собирается (фронтенды), потому что схема отвергнет значение.

## `apps/api`

### Обязательные — без них процесс не поднимется

| Переменная | Слой | Формат | Описание |
|---|---|---|---|
| `WEB_HOST` | адреса | URL | Origin фронтенда: CORS и OAuth redirect |
| `DATABASE_URL` | данные | URL | PostgreSQL connection string. `postgresql://user:pass@host:5432/bitrate` |
| `REDIS_HOST` | данные | строка | Хост Redis |
| `JWT_SECRET` | аутентификация | строка ≥10 символов | Секрет для подписи JWT |
| `S3_ENDPOINT` | файлы | URL | S3-совместимое хранилище объектов: локально SeaweedFS (ADR-0050), в проде Cloudflare R2 (ADR-0072). Другого драйвера (например, локальной ФС) нет. Локально `http://localhost:8333` — его поднимает `task infra:up`; внутри контейнеров `task dev:up` — `http://seaweedfs:8333`. В проде — Cloudflare R2 (`https://<account>.r2.cloudflarestorage.com`, ADR-0072) вместе с `S3_REGION=auto` |
| `S3_BUCKET` | файлы | строка | Бакет с аудио. Для dev-стека `bitrate-audio` |
| `S3_ACCESS_KEY` · `S3_SECRET_KEY` | файлы | строка | Ключи прикладной идентичности, ограниченной одним бакетом. Dev-значения — в `apps/api/.env.example` |

### Опциональные с дефолтом

| Переменная | Слой | По умолчанию | Описание |
|---|---|---|---|
| `NODE_ENV` | рантайм | `development` | `development` / `production` / `test` |
| `PORT` | рантайм | `3000` | Порт HTTP-сервера |
| `TRUST_PROXY_HOPS` | рантайм | `0` | Сколько прокси-хопов доверять (0–5). В prod за nginx — `1` |
| `REDIS_PORT` | данные | `6379` | Порт Redis |
| `JWT_ACCESS_EXPIRES_IN` | аутентификация | `5m` | Срок жизни access token (формат `ms`) |
| `JWT_REFRESH_EXPIRES_IN` | аутентификация | `30d` | Срок жизни refresh token |
| `S3_REGION` | файлы | `us-east-1` | Регион S3 |
| `S3_FORCE_PATH_STYLE` | файлы | `true` | Path-style адресация бакета |
| `S3_SOCKET_TIMEOUT_MS` | файлы | `0` | Закрывает сокет хранилища, по которому столько мс не шли байты; `0` — выключено. Включается только у transcode worker: у API воспроизведение на паузе законно держит сокет без трафика |
| `SMTP_PORT` | почта | `587` | SMTP-порт |
| `HEALTH_CHECK_TIMEOUT_MS` | наблюдаемость | `2000` | Таймаут health-проверок (100–10000) |
| `DEV_MAIL_LOG_TOKENS` | разработка | `false` | Логировать токены писем. В production обязан быть `false` |
| `SUPPORT_EMBED_MODEL` | ассистент поддержки | `openai:text-embedding-3-small` | Модель эмбеддингов базы знаний в формате `provider:model` (ADR-0074). Смена модели строит новую коллекцию при следующем старте |
| `SUPPORT_KNOWLEDGE_DIR` | ассистент поддержки | `../docs/docs` | Корень сайта документации: `help/`, `legal/` и остальные публичные страницы. Образ API кладёт его в `/app/apps/api/knowledge` и задаёт переменную сам |
| `SUPPORT_CHAT_MODEL` | ассистент поддержки | `anthropic:claude-haiku-5-5` | Модель ответов ассистента в формате `provider:model`. Цены моделей для учёта бюджета заданы в `modules/support/chat/model-prices.ts`, неизвестная модель считается по ценам Sonnet 5.5 |
| `SUPPORT_MONTHLY_BUDGET_USD` | ассистент поддержки | `10` | Месячный бюджет на модели в долларах. Когда он исчерпан, новые диалоги сразу уходят оператору |
| `RECOMMENDATIONS_ENGINE` | рекомендации | `genre` | Движок персональной ленты и похожих артистов: `genre` или `co-listening` (ADR-0084). Включение в production описано в [runbook](../infrastructure/recommendations-rollout-runbook.md) |
| `PROMOTION_AI_ENABLED` | AI | `false` | Включает AI-продвижение (ADR-0076). Пока выключено, генерация недоступна, а ключи не нужны |
| `PROMOTION_MODEL_PLAN` · `_COPY` · `_TRANSLATE` · `_CHECK` | AI | см. `.env.example` | Модель задачи в формате `provider:model`; разрешены только `anthropic` и `mistral` |
| `PROMOTION_MODEL_*_FALLBACK` | AI | см. `.env.example` | Резервная модель задачи; пустая строка — без резерва. По умолчанию пусто: продвижение работает только на Anthropic |
| `PROMOTION_AI_MONTHLY_LIMIT_USD` | AI | `2` | Месячный лимит расходов на AI для одного артиста, в долларах |

Имена кук сессии через окружение не настраиваются. Все куки живут на общем `COOKIE_DOMAIN`,
поэтому у каждого типа аккаунта своя пара: `user_*` у плеера, `artist_*` у портала артистов,
`staff_*` у админки (`user_access_token`, `user_refresh_token` и т. д.). С одним общим именем
вход в одно приложение перезаписывал сессию другого. Имена заданы в
`apps/api/src/modules/tokens/session-cookies.ts`, веб-приложения читают их копию из
`@bitrate/contracts` (`SESSION_COOKIE_NAMES`); unit-тест API следит, чтобы копии совпадали.

### Опциональные без дефолта

| Переменная | Слой | Описание |
|---|---|---|
| `USER_WEB_HOST` | адреса | Origin плеера, если он отличается от `WEB_HOST` |
| `ARTIST_WEB_HOST` | адреса | Origin портала артистов |
| `API_BASE_URL` | адреса | Origin API для OAuth callback |
| `REDIS_PASSWORD` | данные | Пароль Redis. Локально Redis без auth, в проде `requirepass` |
| `COOKIE_DOMAIN` | аутентификация | Родительский домен сессионных кук, например `.bitrate.me`. Без него куки host-only, и гейты маршрутов на другом поддомене сессию не увидят |
| `OAUTH_GOOGLE_CLIENT_ID` · `OAUTH_GOOGLE_CLIENT_SECRET` | аутентификация | Google OAuth. Без пары провайдер недоступен |
| `OAUTH_FACEBOOK_APP_ID` · `OAUTH_FACEBOOK_APP_SECRET` | аутентификация | Facebook OAuth, то же правило |
| `S3_PUBLIC_URL` | файлы | Публичный origin раздачи файлов |
| `SMTP_HOST` | почта | SMTP-сервер. Без него письма сброса пароля пишутся в лог |
| `METRICS_TOKEN` | наблюдаемость | Токен доступа к метрикам, минимум 32 символа |
| `RABBITMQ_URL` | уведомления | Брокер notifications-service (ADR-0090). Нужен только публичному процессу API. По умолчанию локальный брокер из `infra/docker-compose.dev.yaml`. Пока брокер недоступен, события ждут в базе API |
| `SENTRY_DSN` | наблюдаемость | DSN проекта API в Sentry. Без него SDK стартует отключённым |
| `QDRANT_URL` | ассистент поддержки | Qdrant с индексом базы знаний (ADR-0075). Локально `http://localhost:6333` (`task infra:up`), в проде `http://qdrant:6333`. Без него индексация пропускается |
| `QDRANT_API_KEY` | ассистент поддержки | Ключ Qdrant. Локально не нужен; в prod-compose обязателен, без него стек не поднимется |
| `OPENAI_API_KEY` | ассистент поддержки | Ключ провайдера эмбеддингов по умолчанию. Без него индексация пропускается с записью в лог |
| `ANTHROPIC_API_KEY` | ассистент поддержки | Ключ модели ответов по умолчанию. Без него, без `OPENAI_API_KEY` или без `QDRANT_URL` чат работает, но каждый диалог сразу передаётся оператору |
| `TELEGRAM_BOT_TOKEN` | ассистент поддержки | Токен бота поддержки от @BotFather (#574). Без него или без `TELEGRAM_WEBHOOK_SECRET` вебхук `/api/v1/support/telegram/webhook` отвечает 404 |
| `TELEGRAM_WEBHOOK_SECRET` | ассистент поддержки | 16–256 символов `A-Z a-z 0-9 _ -`. Telegram присылает его в `X-Telegram-Bot-Api-Secret-Token`, чужой запрос получает 401. Задаётся при регистрации вебхука: `curl -F url=https://<api>/api/v1/support/telegram/webhook -F secret_token=<секрет> https://api.telegram.org/bot<токен>/setWebhook` |
| `MISTRAL_API_KEY` | AI | Ключ Mistral, резервного провайдера AI-продвижения. `ANTHROPIC_API_KEY` общий с ассистентом поддержки. Провайдер без ключа считается недоступным |

### Условно обязательные

Проверяет `superRefine` в конце схемы — эти правила срабатывают уже после того, как отдельные
поля прошли валидацию:

| Правило | Когда включается |
|---|---|
| `EMAIL_FROM` обязателен | задан `SMTP_HOST` |
| `SMTP_USER` и `SMTP_PASS` только парой | задан любой из двух |
| `DEV_MAIL_LOG_TOKENS` обязан быть `false` | `NODE_ENV=production` |
| Ключ и цена есть у каждой модели из `PROMOTION_MODEL_*` (проверяет `PromotionModule` при старте, не `superRefine`) | `PROMOTION_AI_ENABLED=true` |

### Читаются в обход схемы

Эти переменные схема не описывает и не проверяет — опечатка в них не будет замечена при старте:

| Переменная | Где | Зачем |
|---|---|---|
| `SENTRY_ENVIRONMENT` | `src/instrument.ts` | Окружение события в Sentry. Приоритетнее `NODE_ENV` |
| `SENTRY_RELEASE` | `src/instrument.ts` | Релиз, из которого собран образ |
| `SEED_USER_PASSWORD` | сиды Prisma | Пароль тестовых пользователей |

`instrument.ts` импортируется раньше `ConfigModule`, поэтому читает `process.env` напрямую —
провалидировать эти две через схему нельзя без переноса инициализации Sentry.

## `apps/notifications-service`

| Переменная | Обязательна | Описание |
|---|---|---|
| `DATABASE_URL` | да | Собственная база сервиса, не база API |
| `RABBITMQ_URL` | да | Брокер, тот же, что у API, вместе с vhost |
| `JWT_SECRET` · `JWT_ACCESS_EXPIRES_IN` | да · `5m` | Должны совпадать со значениями API, иначе каждый запрос получит 401 |
| `WEB_HOST` · `USER_WEB_HOST` | `http://localhost:3001` · нет | Origin web-player для CORS; `USER_WEB_HOST` важнее, как в API |
| `PORT` | `3010` | HTTP-порт |
| `TRUST_PROXY_HOPS` | `0` | Сколько прокси стоит перед сервисом |
| `METRICS_TOKEN` · `SENTRY_DSN` | нет | Как в API; у сервиса свой проект Sentry |

## `apps/support-service`

В проде пока работает копия поддержки внутри `apps/api`, поэтому там нужны переменные из его раздела.

| Переменная | Обязательна | Описание |
|---|---|---|
| `DATABASE_URL` | да | Собственная база сервиса, не база API |
| `RABBITMQ_URL` | да | Брокер, тот же, что у API, вместе с vhost |
| `JWT_SECRET` · `JWT_ACCESS_EXPIRES_IN` | да · `5m` | Должны совпадать со значениями API, иначе вошедшие пользователи считаются гостями |
| `PORT` · `INTERNAL_PORT` | `3011` · `3012` | Публичный порт и порт операторского API. Второй доступен только admin-api, наружу его не открывать |
| `WEB_HOST` · `USER_WEB_HOST` · `ARTIST_WEB_HOST` | `http://localhost:3001` · нет · `http://localhost:3002` | Origin web-player и web-artists для CORS; `USER_WEB_HOST` важнее `WEB_HOST` |
| `TRUST_PROXY_HOPS` | `0` | Сколько прокси стоит перед сервисом |
| `QDRANT_URL` · `QDRANT_API_KEY` · `OPENAI_API_KEY` · `ANTHROPIC_API_KEY` · `SUPPORT_CHAT_MODEL` · `SUPPORT_EMBED_MODEL` | нет | Как в API. Без ассистента каждый диалог сразу передаётся оператору |
| `SUPPORT_MONTHLY_BUDGET_USD` | `10` | Месячный расход на модель в долларах; дальше диалоги уходят оператору |
| `SUPPORT_KNOWLEDGE_DIR` | `../docs/docs` | Каталог со статьями `help/` и `legal/`; в образе своя копия |
| `TELEGRAM_BOT_TOKEN` · `TELEGRAM_WEBHOOK_SECRET` | нет | Как в API |
| `METRICS_TOKEN` · `SENTRY_DSN` | нет | Как в API |

## `apps/web-player`

Ни одна переменная не обязательна для обычной сборки. Обязательность включает
`ENFORCE_DEPLOY_ENV`, который выставляет только `Dockerfile` на стадии сборки образа: локальный
`next build`, typecheck и E2E проходят без единой переменной.

| Переменная | Обязательна | Описание |
|---|---|---|
| `NODE_ENV` | нет, `development` | Next выставляет сам |
| `NEXT_PUBLIC_API_URL` | при деплое | Origin API для браузера |
| `API_URL` | при деплое | Origin API для SSR. В Docker — внутренний адрес `http://api:3000` |
| `NEXT_PUBLIC_SITE_URL` | при деплое | Собственный origin. При деплое обязан быть HTTPS, не localhost и без пути |
| `NEXT_PUBLIC_SUPPORT_CHAT_URL` | при деплое с включённым чатом | Origin чата поддержки `apps/support-chat` (ADR-0091), локально `http://localhost:3011`. Сам чат включает `NEXT_PUBLIC_SUPPORT_CHAT_ENABLED=true` |
| `NEXT_PUBLIC_SENTRY_DSN` | нет | DSN проекта `player`. Без него SDK стартует отключённым |
| `NEXT_PUBLIC_SENTRY_ENVIRONMENT` | нет | Окружение событий Sentry |

Сборочные и служебные — вне схемы:

| Переменная | Кто ставит | Зачем |
|---|---|---|
| `ENFORCE_DEPLOY_ENV` | `Dockerfile` | Включает требование трёх URL выше |
| `SENTRY_AUTH_TOKEN` | CI | Загрузка source maps. Секрет, в отличие от DSN |
| `SENTRY_ENVIRONMENT` | деплой | Фолбэк для окружения на сервере |
| `NEXT_RUNTIME` | Next.js | `nodejs` или `edge` — по нему `instrumentation.ts` выбирает конфиг |
| `CI` | CI | Подробность логов Sentry при сборке |
| `BASE_URL` | разработчик | Адрес для Playwright-скриншотов вместо поднятия своего сервера |

Все `NEXT_PUBLIC_*` впекаются в бандл при сборке — значение фиксируется в образе, и переменная
на сервере его уже не изменит.

## `apps/web-artists`

| Переменная | Обязательна | Описание |
|---|---|---|
| `NODE_ENV` | нет, `development` | Next выставляет сам |
| `NEXT_PUBLIC_API_URL` | нет, `http://localhost:3000` | Origin API |
| `VITE_PLAYER_URL` | нет, `http://localhost:3001` | Публичный адрес плеера для ссылок на вышедшие альбомы; в compose берётся из `NEXT_PUBLIC_SITE_URL` плеера |
| `VITE_SUPPORT_CHAT_URL` | при деплое с включённым чатом | Origin чата поддержки `apps/support-chat` (ADR-0091), локально `http://localhost:3011`. Сам чат включает `VITE_SUPPORT_CHAT_ENABLED=true` |

Имена кук сессии портал берёт из `@bitrate/contracts` (`SESSION_COOKIE_NAMES.artist`), а не из
окружения.

## `apps/desktop`

Собственных переменных нет ни одной. Renderer не обращается к `import.meta.env`, а Rust-сторона
не вызывает `std::env::var` — то есть ни одно значение снаружи в приложение сейчас не попадает.

Единственная переменная, которую читает код, — `TAURI_DEV_HOST` в `vite.config.ts`: её
экспортирует сама `tauri dev`, когда сервер раздаётся на устройство в локальной сети, и по ней
конфиг выбирает host и адрес HMR. Задавать её вручную не нужно.

Механика на будущее, из установленного Vite:

- В renderer попадают **только** переменные с префиксом `VITE_` — `resolveEnvPrefix` в
  `vite/dist/node` подставляет `VITE_` по умолчанию, и этот префикс здесь не переопределён.
  Переменная без него существует лишь в процессе сборки.
- Файлы читаются в порядке `.env`, `.env.local`, `.env.<mode>`, `.env.<mode>.local` — каждый
  следующий перекрывает предыдущий. `mode` — это `development` для `vite dev`, `production` для
  `vite build`, и произвольный при `--mode`.
- Валидации нет: схемы вроде `env.schema.ts` у этого приложения не существует.

## `apps/mobile`

Собственных переменных тоже нет. Код читает единственную — `EXPO_OS` в `external-link.tsx` и
`haptic-tab.tsx`, — но её выставляет рантайм Expo, это платформа (`ios` / `android` / `web`), а
не настройка.

Механика, из исходников `@expo/env`:

- В бандл попадают **только** переменные с префиксом `EXPO_PUBLIC_`; они инлайнятся при
  трансформации Metro. Остальные видны лишь процессу CLI.
- Файлы читаются в порядке `.env.<mode>.local`, `.env.local`, `.env.<mode>`, `.env`, где `mode`
  берётся из `NODE_ENV`. **При `NODE_ENV=test` файл `.env.local` намеренно пропускается.**
  Если `NODE_ENV` не задан, список сокращается до `.env.local` и `.env`.
- Уже существующая переменная процесса **не перезаписывается** значением из файла.
- `EXPO_NO_DOTENV=1` отключает загрузку целиком.
- Валидации нет.

Контейнер Expo в `docker-compose.dev.yaml` получает `NODE_ENV`,
`EXPO_DEVTOOLS_LISTEN_ADDRESS` и `REACT_NATIVE_PACKAGER_HOSTNAME` — это служебные настройки
Metro, а не конфигурация приложения.

:::note[`.env` в `apps/mobile` не в игноре]
`apps/mobile/.gitignore` исключает только `.env*.local`, поэтому лежащий там `.env` попадёт в
коммит при первом `git add`. Для публичных `EXPO_PUBLIC_*` это безвредно, но секрету в этом
файле не место — в бандл он всё равно попал бы открытым текстом.
:::

## Инфраструктурные

Приложения их не читают — они существуют только для `infra/docker-compose.*.yaml` и деплоя:

| Переменная | Где | Описание |
|---|---|---|
| `DOMAIN` | prod | Домен для nginx и TLS |
| `IMAGE_TAG` | prod | Тег образов, к которому привязан откат |
| `POSTGRES_USER` · `POSTGRES_PASSWORD` · `POSTGRES_DB` · `POSTGRES_PORT` | все стеки | Параметры контейнера Postgres |
| `SHADOW_DATABASE_URL` | dev (Docker) | Shadow-база для миграций Prisma |
| `API_PORT` · `WEB_PORT` · `WEB_ARTISTS_PORT` · `DOCS_PORT` · `DESKTOP_PORT` | dev (Docker) | Проброс портов |
| `MOBILE_HOST` · `MOBILE_METRO_PORT` · `MOBILE_METRO_UI_PORT` · `MOBILE_WEB_PORT` · `MOBILE_DEVTOOLS_PORT` | dev (Docker) | Сервисы Expo за профилем |
| `NGINX_HTTP_PORT` · `NGINX_HTTPS_PORT` | dev (Docker) | Порты reverse-proxy |
| `RABBITMQ_PORT` · `RABBITMQ_UI_PORT` · `NOTIFICATIONS_POSTGRES_PORT` · `SUPPORT_POSTGRES_PORT` | dev (Docker) | Порты брокера и баз notifications-service и support-service |
| `RABBITMQ_PASSWORD` · `NOTIFICATIONS_POSTGRES_PASSWORD` · `SUPPORT_POSTGRES_PASSWORD` | prod (k8s) | Обязательны. Буквы и цифры, от 16 символов |
| `NOTIFICATIONS_SENTRY_DSN` · `SUPPORT_SENTRY_DSN` | prod (k8s) | `SENTRY_DSN` для notifications-service и support-service |

## Пустое значение — не то же самое, что отсутствие

Правило, которое стоит запомнить прежде шаблонов: **`.default()` в Zod срабатывает только на
отсутствующую переменную.** Пустая строка — это значение, и она проходит через схему как есть.
Строка `PORT=` в `.env` не даёт 3000.

Замеры на реальной схеме `apps/api/env.schema.ts`:

| Запись | Что получает приложение |
|---|---|
| `PORT=` · `REDIS_PORT=` · `SMTP_PORT=` | `0` — молча, сервер слушает случайный порт |
| `S3_FORCE_PATH_STYLE=` | `false`, при дефолте `true` — молча наоборот |
| `S3_REGION=` | пустая строка вместо `us-east-1` |
| `NODE_ENV=` · `HEALTH_CHECK_TIMEOUT_MS=` · `DEV_MAIL_LOG_TOKENS=` | ошибка валидации, старт прерван |
| `JWT_ACCESS_EXPIRES_IN=` · `JWT_REFRESH_EXPIRES_IN=` | исключение внутри `ms()` — падение без внятного сообщения Zod |
| `METRICS_TOKEN=` · `USER_WEB_HOST=` · `ARTIST_WEB_HOST=` · `COOKIE_DOMAIN=` · `API_BASE_URL=` · `EMAIL_FROM=` · `SENTRY_DSN=` · `S3_PUBLIC_URL=` | ошибка валидации, хотя переменная объявлена `.optional()` |

Пустую строку безопасно переживают только `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`,
`REDIS_PASSWORD` и обе пары `OAUTH_*` — у них нет проверки формата.

Отсюда правило для шаблонов ниже: **опциональная переменная либо несёт реальное значение, либо
остаётся закомментированной.** Привычка «оставить пустым, чтобы было видно» здесь ломает старт.

В `apps/web-player` этой ловушки нет: его схема пропускает URL через `optionalUrl`, который
превращает пустую строку в `undefined` — специально ради `ENV X=${X}` в Dockerfile, где
непереданный `ARG` приходит пустым.

## Шаблон `.env` для `apps/api`

Порядок групп: обязательные → необязательные с дефолтом → необязательные без дефолта →
условно обязательные. Внутри каждой группы переменные идут по слоям приложения: рантайм,
адреса, данные, аутентификация, файлы, почта, наблюдаемость, разработка.

```env
# ══════════ 1. REQUIRED ══════════
# The process will not start without any one of these.

# addresses
WEB_HOST=http://localhost:3001
# data
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/bitrate
REDIS_HOST=localhost
# auth
JWT_SECRET=change-me-at-least-10-chars
# files — S3-compatible object storage is the only storage backend. These are the development
# defaults of the SeaweedFS service that `task infra:up` starts (published on localhost:8333).
# Inside the `task dev:up` containers the endpoint is http://seaweedfs:8333 instead, which the
# compose file sets itself.
S3_ENDPOINT=http://localhost:8333
S3_BUCKET=bitrate-audio
S3_ACCESS_KEY=bitrateDevAccessKey
S3_SECRET_KEY=bitrateDevSecretKeyChangeMe0001
# support assistant knowledge index (ADR-0075). Without OPENAI_API_KEY the ingest is skipped.
QDRANT_URL=http://localhost:6333
# OPENAI_API_KEY=sk-...
# ANTHROPIC_API_KEY=sk-ant-...
# support bot in Telegram (#574): both, or the webhook answers 404
# TELEGRAM_BOT_TOKEN=123456:ABC...
# TELEGRAM_WEBHOOK_SECRET=change-me-to-a-long-random-string

# ══════════ 2. OPTIONAL, WITH A DEFAULT ══════════
# The values below match the schema defaults: drop a line entirely if you like,
# but never leave it empty — an empty string does not fall back to the default.

# runtime
NODE_ENV=development
PORT=3000
TRUST_PROXY_HOPS=0
# data
REDIS_PORT=6379
# auth
JWT_ACCESS_EXPIRES_IN=5m
JWT_REFRESH_EXPIRES_IN=30d
# files
S3_REGION=us-east-1
S3_FORCE_PATH_STYLE=true
S3_SOCKET_TIMEOUT_MS=0
# mail
SMTP_PORT=587
# observability
HEALTH_CHECK_TIMEOUT_MS=2000
# development — must be false in production, or the process refuses to start
DEV_MAIL_LOG_TOKENS=false
# recommendations (ADR-0084)
RECOMMENDATIONS_ENGINE=genre
# AI promotion (ADR-0076) — off until enabled; when on, every task's model must have a key
PROMOTION_AI_ENABLED=false
PROMOTION_MODEL_PLAN="anthropic:claude-sonnet-5-5"
PROMOTION_MODEL_PLAN_FALLBACK=""
PROMOTION_MODEL_COPY="anthropic:claude-sonnet-5-5"
PROMOTION_MODEL_COPY_FALLBACK=""
PROMOTION_MODEL_TRANSLATE="anthropic:claude-haiku-5-5"
PROMOTION_MODEL_TRANSLATE_FALLBACK=""
PROMOTION_MODEL_CHECK="anthropic:claude-haiku-5-5"
PROMOTION_MODEL_CHECK_FALLBACK=""
# monthly AI allowance per artist, in US dollars
PROMOTION_AI_MONTHLY_LIMIT_USD=2

# ══════════ 3. OPTIONAL, NO DEFAULT ══════════
# Uncomment only together with a real value.

# addresses — origin with no path; the /api prefix is added by the client
#USER_WEB_HOST=http://localhost:3001
#ARTIST_WEB_HOST=http://localhost:3002
#API_BASE_URL=http://localhost:3000
# data
#REDIS_PASSWORD=
# auth — parent domain for the session cookies when the API and the web apps sit on
# different subdomains
#COOKIE_DOMAIN=.bitrate.me
# auth — OAuth; a provider is enabled only by a complete pair
#OAUTH_GOOGLE_CLIENT_ID=
#OAUTH_GOOGLE_CLIENT_SECRET=
#OAUTH_FACEBOOK_APP_ID=
#OAUTH_FACEBOOK_APP_SECRET=
# files
#S3_PUBLIC_URL=https://cdn.bitrate.me
# mail — enables the whole block below; without it reset emails go to the log
#SMTP_HOST=localhost
# observability
#METRICS_TOKEN=at-least-32-characters-long-token
#SENTRY_DSN=
# observability — the schema does not validate these two; src/instrument.ts reads them directly
#SENTRY_ENVIRONMENT=development
#SENTRY_RELEASE=
# development — password for the seeded users, password123 by default
#SEED_USER_PASSWORD=

# ══════════ 4. CONDITIONALLY REQUIRED ══════════
# Each becomes required as soon as its condition holds.

# mail — required once SMTP_HOST is set
#EMAIL_FROM=no-reply@bitrate.me
# mail — only as a pair: either one alone aborts startup
#SMTP_USER=
#SMTP_PASS=
# AI promotion — a key for every provider a PROMOTION_MODEL_* names once PROMOTION_AI_ENABLED=true
# (ANTHROPIC_API_KEY above is shared with the support assistant). Mistral is opt-in: set this
# only if a PROMOTION_MODEL_* names a mistral: model
#MISTRAL_API_KEY=
```

## Шаблон `.env` для `apps/web-player`

Обязательных нет: требование трёх URL включает только `ENFORCE_DEPLOY_ENV`, который выставляет
`Dockerfile` при сборке образа, поэтому они попадают в группу условно обязательных.

```env
# ══════════ 1. OPTIONAL, WITH A DEFAULT ══════════
# runtime — Next.js sets NODE_ENV itself; this line only overrides it
#NODE_ENV=development

# ══════════ 2. OPTIONAL, NO DEFAULT ══════════
# observability — without a DSN the SDK starts disabled; the value is inlined into the bundle
#NEXT_PUBLIC_SENTRY_DSN=
#NEXT_PUBLIC_SENTRY_ENVIRONMENT=development
# build — not needed locally; the Dockerfile and CI supply them
#SENTRY_AUTH_TOKEN=
#ENFORCE_DEPLOY_ENV=1

# ══════════ 3. CONDITIONALLY REQUIRED ══════════
# Required under ENFORCE_DEPLOY_ENV, that is, in the image build.
# Set them locally anyway — without them the client has nowhere to call.

# addresses — for the browser and for SSR; inside Docker API_URL is the internal http://api:3000
NEXT_PUBLIC_API_URL=http://localhost:3000
API_URL=http://localhost:3000
# addresses — on a deploy this must be HTTPS, not localhost, and carry no path
NEXT_PUBLIC_SITE_URL=http://localhost:3001
```

## Шаблон `.env` для `apps/web-artists`

Обязательных, необязательных без дефолта и условных здесь нет — обе переменные схемы
имеют дефолт.

```env
# ══════════ 1. OPTIONAL, WITH A DEFAULT ══════════
# addresses
NEXT_PUBLIC_API_URL=http://localhost:3000
# public Bitrate player, for links to released albums
VITE_PLAYER_URL=http://localhost:3001
# runtime — Next.js sets NODE_ENV itself
#NODE_ENV=development
```

`apps/web-artists/env.schema.ts` объявляет `validateEnv()`, но её никто не вызывает — схема
этого приложения сейчас ничего не проверяет. Пустое значение здесь не уронит сборку, но дойдёт
до API-клиента как пустой origin.

## Шаблон `.env` для `apps/desktop`

Ни одной переменной приложение пока не читает, поэтому весь шаблон — заготовка под будущую
конвенцию. Файла в репозитории сейчас нет.

```env
# ══════════ 1. OPTIONAL, NO DEFAULT ══════════
# Nothing in this app reads a variable of its own yet. Only VITE_* reaches the
# renderer through import.meta.env; the Rust side reads no environment at all.

# addresses — the convention to follow once an API client lands here
#VITE_API_URL=http://localhost:3000

# ══════════ 2. SET BY THE TOOLCHAIN ══════════
# `tauri dev` exports this when serving to a device on the LAN, and
# vite.config.ts reads it to pick the host and the HMR address. Do not set it by hand.
#TAURI_DEV_HOST=192.168.1.100
```

## Шаблон `.env.test` для `apps/desktop`

Vite читает `.env.test` только при `--mode test`, а тестового раннера в этом приложении нет —
файл сейчас никем не используется.

```env
# ══════════ 1. OPTIONAL, NO DEFAULT ══════════
# Read only under `vite --mode test`. There is no test runner in this app yet.
#VITE_API_URL=http://localhost:3000
```

## Шаблон `.env` для `apps/mobile`

```env
# ══════════ 1. OPTIONAL, NO DEFAULT ══════════
# Only EXPO_PUBLIC_* is inlined into the bundle; anything else stays in the CLI
# process and is invisible to the app. Values here ship in plain text — no secrets.

# addresses — the convention to follow once an API client lands here
#EXPO_PUBLIC_API_URL=http://localhost:3000
```

## Шаблон `.env.test` для `apps/mobile`

Expo подхватит этот файл при `NODE_ENV=test`; тестового раннера в приложении пока нет.

```env
# ══════════ 1. OPTIONAL, NO DEFAULT ══════════
# Expo reads this file when NODE_ENV=test — and in that mode it deliberately
# skips .env.local, so anything a developer keeps there will not apply.
#EXPO_PUBLIC_API_URL=http://localhost:3000
```
