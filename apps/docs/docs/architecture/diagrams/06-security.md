---
sidebar_position: 6
verified_commit: da885e0c1
---

# Security architecture

## Security overview

Status: Implemented

Controls by layer, from the edge to the data.

```mermaid
flowchart TB
  subgraph e["Edge"]
    e1["TLS 1.2 and 1.3, HSTS"] ~~~ e2["Rate limits per address"] ~~~ e3["Operator routes answer 404<br/>on the public host"] ~~~ e4["Cloudflare Access<br/>for admin and metrics"]
  end
  subgraph a["Application"]
    a1["Session guards per audience"] ~~~ a2["Staff permissions"] ~~~ a3["Zod input validation"] ~~~ a4["Helmet and CSP"] ~~~ a5["Audit log of mutations"]
  end
  subgraph c["Content"]
    c1["Play sessions, revocable"] ~~~ c2["Pacing per track and listener"] ~~~ c3["CMAF cbcs encryption"]
  end
  subgraph d["Data"]
    d1["argon2id passwords"] ~~~ d2["Session tokens stored as SHA-256"] ~~~ d3["Content keys wrapped<br/>with AES-256-GCM"] ~~~ d4["Encrypted backups"]
  end
  subgraph p["Platform"]
    p1["Non-root, read-only pods"] ~~~ p2["NetworkPolicies"] ~~~ p3["k3s secrets encryption"] ~~~ p4["Image and code scans in CI"]
  end
  e --> a --> c --> d
  p --- d
```

Sources: `infra/nginx/templates/prod.conf.template`, `apps/api/src/http-bootstrap.ts`, `apps/api/src/modules/auth-core`, `apps/api/src/modules/tracks/encryption`, `infra/k8s/install-k3s.sh`, `.github/workflows/security_reusable.yml`

## Trust boundaries

Status: Implemented

Each box trusts only what is inside it. Labels name the check on the border.

```mermaid
flowchart LR
  subgraph z0["Untrusted"]
    br["Browsers, apps"]
    tg["Telegram"]
  end
  subgraph z1["Cloudflare"]
    acc["Access"]
  end
  subgraph z2["Edge"]
    ng["nginx"]
  end
  subgraph z3["Application pods"]
    api["api"]
    aapi["admin-api"]
    ns["notifications-service"]
    wk["worker"]
  end
  subgraph z4["Data pods"]
    db[("PostgreSQL, Redis,<br/>RabbitMQ, Qdrant")]
  end
  subgraph z5["Third parties"]
    r2[("R2")]
    ai["AI providers"]
  end
  subgraph z6["Backup"]
    bk[("bitrate-backups")]
  end
  br -->|"TLS, rate limit"| ng
  tg -->|"webhook secret"| ng
  br -->|"staff identity"| acc -->|"tunnel"| ng
  ng -->|"session cookie"| api & ns
  ng -->|"staff session and permission"| aapi
  api & aapi & wk -->|"password, NetworkPolicy"| db
  api & wk -->|"bucket token"| r2
  api -->|"API key, output checks"| ai
  db -->|"separate token,<br/>unknown to the app"| bk
```

Sources: `infra/k8s/base/network-policies.yaml`, `infra/k8s/components/notifications/network-policies.yaml`, `infra/nginx/snippets/admin-routes.conf`, `infra/k8s/deploy.sh`

## Authentication flow

Status: Implemented

Listener sign-in with a password, optional TOTP and token rotation. Artists use the same core with their own tables and cookies ([ADR-0061](../0061-shared-account-auth-core.md)).

```mermaid
sequenceDiagram
  autonumber
  participant C as Client
  participant A as api
  participant D as PostgreSQL

  C->>A: POST /auth/login
  A->>D: Find the account
  alt Locked
    A-->>C: 429
  else Wrong password
    A->>D: failedLoginAttempts + 1, lock 15 min at 5
    A-->>C: 401
  else Correct
    alt 2FA on
      A-->>C: Pending token, 10 min
      C->>A: POST /auth/2fa/verify-login
      A->>A: Verify TOTP
    end
    A->>D: Store SHA-256 of both tokens in the session
    A-->>C: HttpOnly cookies, access 5 min, refresh 30 d
  end
  C->>A: Request with the access cookie
  A->>A: Verify the JWT signature and audience
  A->>D: Account active and session row present?
  A-->>C: Data, or 401
  C->>A: POST /auth/refresh after a 401
  A->>D: Replace both hashes where the old one matches
  A-->>C: New pair, the old refresh token stops working
```

Social sign-in for the desktop and mobile apps goes through the system browser:

```mermaid
sequenceDiagram
  autonumber
  participant N as Native app
  participant B as System browser
  participant A as api
  participant P as Google or Facebook
  participant R as Redis

  N->>N: Create a PKCE verifier and challenge
  N->>B: Open the OAuth start URL with the challenge
  B->>A: GET /auth/oauth/{provider}
  A-->>B: Redirect with state
  B->>P: Sign in
  P-->>A: Callback with a code
  A->>R: Store the user id and challenge under a hashed one-time code, 60 s
  A-->>N: Deep link with the code
  N->>A: POST /auth/oauth/exchange with code and verifier
  A->>R: GETDEL, compare the challenge
  A-->>N: Session cookies
```

Sources: `apps/api/src/modules/auth-core`, `apps/api/src/modules/users-auth`, `apps/api/src/modules/artists-auth`, `apps/api/src/modules/tokens`, `apps/api/env.schema.ts`

## Authorization

Status: Implemented

```mermaid
flowchart TB
  req([Request]) --> aud{"Route audience"}
  aud -- listener --> g1["UserAuth: type user"] --> own1["Owner check in the service"]
  aud -- artist --> g2["ArtistAuth: type artist"] --> own2["ownerArtistId in every query"] --> pe{"Promotion route?"}
  pe -- yes --> pf["promotionEnabled flag"]
  aud -- staff --> g3["AdminAuth: type staff"] --> rp{"Permission required?"}
  rp -- yes --> ad{"Built-in ADMIN?"}
  ad -- yes --> ok([Allow])
  ad -- no --> has{"In the staff member's<br/>own permission list?"}
  has -- yes --> ok
  has -- no --> no([403])
  rp -- no --> ok
  aud -- "audio bytes, licence" --> tk["Play session token for this track"] --> ok
  own1 & own2 & pf --> ok
  subgraph roles["Roles are templates copied to staff"]
    r1["ADMIN"] ~~~ r2["MODERATOR"] ~~~ r3["Custom roles"]
  end
  prot["staff and roles permissions<br/>can never be granted"] --- roles
  roles --- has
```

Sources: `apps/api/src/modules/admin-auth`, `apps/api/src/modules/auth-core/session-auth.guard.ts`, `apps/api/src/modules/promotion/access`, `apps/api/src/infra/seeds/built-in-roles.ts`

## Threat model

Status: Implemented

STRIDE threats and the control that answers each one. The last column lists risks the ADRs accept.

```mermaid
flowchart LR
  subgraph T["Threat"]
    t1["Spoofing: password guessing"]
    t2["Spoofing: stolen refresh token"]
    t3["Tampering: stale or parallel edits"]
    t4["Repudiation: who changed it"]
    t5["Disclosure: ripping the catalogue"]
    t6["Disclosure: database dump"]
    t7["Denial: request floods"]
    t8["Denial: AI cost abuse"]
    t9["Elevation: listener to operator"]
    t10["Injection: model invents facts"]
  end
  subgraph C["Control"]
    c1["Lock after 5 tries, 10 per min, TOTP"]
    c2["Rotation, session row, revoke"]
    c3["Version guards, conditional updates"]
    c4["AuditLog, 12 months"]
    c5["Sessions, pacing, 40 and 120 track limits, cbcs"]
    c6["Hashes, wrapped keys, KEK outside the DB"]
    c7["nginx zones, Redis throttler"]
    c8["Monthly budgets, token caps, turn lock"]
    c9["Separate process, host, cookies, Access"]
    c10["Schema and grounding checks"]
  end
  subgraph R["Accepted"]
    r1["ClearKey hands the key to the browser (ADR-0077)"]
    r2["JWT secret shared with one service (ADR-0085)"]
    r3["Audio and backups in one Cloudflare account (ADR-0072)"]
  end
  t1 --> c1
  t2 --> c2
  t3 --> c3
  t4 --> c4
  t5 --> c5 --> r1
  t6 --> c6 --> r3
  t7 --> c7
  t8 --> c8
  t9 --> c9 --> r2
  t10 --> c10
```

Sources: `apps/api/src/modules/auth-core/account-auth.core.ts`, `apps/api/src/modules/tracks/playback`, `apps/api/src/modules/support/chat`, `apps/api/src/modules/promotion/ai`, `apps/api/src/infra/observability/audit.interceptor.ts`, `infra/nginx/snippets/upstreams.conf`

## Network security

Status: Implemented

Ingress allowed by NetworkPolicies. Pods without a policy, such as the web apps, accept traffic from inside the cluster. Egress is not restricted.

```mermaid
flowchart LR
  subgraph b["namespace bitrate"]
    api & worker & aapi["admin-api"] & migrate & backup
    ns["notifications-service"]
    mn["migrate-notifications"]
    pg[("postgres 5432")]
    rd[("redis 6379")]
    qd[("qdrant 6333")]
    pgn[("postgres-notifications 5432")]
    mq{{"rabbitmq 5672"}}
  end
  subgraph m["namespace monitoring, default deny"]
    pe["postgres-exporter"]
    re["redis-exporter"]
    pr["prometheus"]
    gr["grafana"]
    lk["loki"]
    al["alloy"]
    cf["cloudflared"]
  end
  api & worker & aapi & migrate & backup --> pg
  api & worker & aapi --> rd
  api & worker & aapi --> qd
  ns & mn & backup --> pgn
  api & ns --> mq
  pe --> pg
  re --> rd
  pr -->|"15692"| mq
  cf --> gr --> pr
  gr --> lk
  al --> lk
  pr --> pe & re
```

Sources: `infra/k8s/base/network-policies.yaml`, `infra/k8s/components/notifications/network-policies.yaml`, `infra/k8s/monitoring/network-policies.yaml`

## Secrets management

Status: Implemented

GitHub is the source. The server's `.env` is rewritten on every deploy.

```mermaid
flowchart LR
  gh["GitHub environment production<br/>secrets and variables"] -->|"preflight, then SSH"| env[".env on the server, mode 600"]
  env --> ds["deploy.sh"]
  ds --> s1["Secret bitrate-env<br/>without Grafana, Loki<br/>and staff bot values"]
  ds --> s2["Secret backup-env"]
  ds --> s3["Secret monitoring-env"]
  s1 --> app["Application pods"]
  s1 & s2 --> bk["Backup CronJobs"]
  s3 --> mon["Monitoring pods"]
  etcd["k3s secrets encryption at rest"] --- s1 & s2 & s3
  off["Kept outside the server and R2:<br/>RESTIC_PASSWORD"] --- s2
  kek["PLAYBACK_KEY_ENCRYPTION_KEY<br/>losing it makes encrypted tracks unplayable"] --- s1
```

Sources: `infra/k8s/deploy.sh`, `infra/k8s/monitoring/deploy.sh`, `infra/k8s/install-k3s.sh`, `.github/workflows/deploy_reusable.yml`, `apps/docs/docs/infrastructure/deployment.md`

## Sensitive data flow

Status: Implemented

Where personal data goes and where it is cut.

```mermaid
flowchart LR
  u["Listener"] -->|"email, password, IP"| ng["nginx"]
  ng -->|"access log, play token redacted"| al
  ng --> api["api"]
  api -->|"argon2id hash, email"| pg[("PostgreSQL")]
  api -->|"IP and action"| au[("AuditLog, 12 months")]
  api -->|"listening history"| pg
  api -->|"address, one-time token"| sm["SMTP provider"]
  api -->|"message text, help excerpts"| ai["Chat model provider"]
  api -->|"release facts, artist voice"| ai
  api -->|"errors"| se["Sentry"]
  api -->|"pod logs"| al["Alloy redacts tokens,<br/>codes, Access assertions"] --> lk[("Loki on R2, 30 days")]
  pg -->|"dump, encrypted by restic"| bk[("Backups on R2")]
```

Support message text is never written to the logs.

Sources: `infra/nginx/nginx.conf`, `infra/observability/alloy/config.prod.alloy`, `apps/api/src/infra/observability`, `apps/api/src/modules/support/chat/support-turn.service.ts`, `infra/backup/backup-postgres.sh`, `apps/docs/docs/legal/privacy-policy.md`

## Identity lifecycle

Status: Implemented

```mermaid
stateDiagram-v2
  state "Listener" as L {
    [*] --> Unverified: register
    [*] --> Active: social sign-in
    Unverified --> Active: verify email, 24 h link
    Active --> Locked: 5 wrong passwords
    Locked --> Active: 15 min
    Active --> SelfDeleted: delete account
    SelfDeleted --> Active: 29 days to restore
    Active --> Deactivated: by operator
    Deactivated --> Active: restored
    SelfDeleted --> Purged: account-purge job
    Deactivated --> Purged: job or operator
    Purged --> [*]
  }
```

```mermaid
stateDiagram-v2
  state "Staff" as S {
    [*] --> Employed: created by an administrator
    Employed --> LockedOut: 5 wrong passwords
    LockedOut --> Employed: 15 min
    Employed --> Employed: role or permissions changed
    Employed --> Removed: soft delete
    Removed --> [*]
  }
```

Sources: `apps/api/src/modules/auth-core/account-auth.core.ts`, `apps/api/src/modules/users-auth/account-deletion`, `apps/api/src/modules/users/account-purge`, `apps/api/src/modules/admin/staff`, `apps/api/src/modules/admin-auth/admin-auth.service.ts`
