# PostgreSQL with the pgvector extension, used by every environment (dev, CI, prod).
#
# Built on the same postgres:16-alpine base the databases already run on, not on the upstream
# pgvector/pgvector image: that one is Debian (glibc), and attaching an existing alpine (musl)
# data directory to a glibc server changes text collation under the existing btree indexes
# (email, username, slug), which silently corrupts lookups until a full REINDEX. Staying on
# musl keeps every existing volume valid. See ADR-0080.
FROM postgres:16-alpine

ARG PGVECTOR_VERSION=0.8.7
ARG PGVECTOR_SHA256=cac0b10c360f05b2d521200105ba3697e773d4cd3731f5a915a7e37ebe0bea85

# apk upgrade takes the security fixes Alpine released after the base image was built.
# OPTFLAGS="" drops pgvector's default -march=native, so an image built on a CI runner also
# runs on a host with an older CPU. with_llvm=no skips the JIT bitcode, which would otherwise
# need the exact clang/llvm version the base image's server was compiled with.
RUN set -eux; \
    apk upgrade --no-cache; \
    apk add --no-cache --virtual .pgvector-build build-base; \
    wget -q -O /tmp/pgvector.tar.gz \
      "https://github.com/pgvector/pgvector/archive/refs/tags/v${PGVECTOR_VERSION}.tar.gz"; \
    echo "${PGVECTOR_SHA256}  /tmp/pgvector.tar.gz" | sha256sum -c -; \
    mkdir /tmp/pgvector; \
    tar -xzf /tmp/pgvector.tar.gz -C /tmp/pgvector --strip-components=1; \
    make -C /tmp/pgvector OPTFLAGS="" with_llvm=no; \
    make -C /tmp/pgvector OPTFLAGS="" with_llvm=no install; \
    rm -rf /tmp/pgvector /tmp/pgvector.tar.gz; \
    apk del --no-network .pgvector-build

# The server never needs root. The base image's entrypoint supports a non-root start: PGDATA is
# created world-writable (1777) for a fresh volume, and existing volumes are already owned by
# `postgres` from the entrypoint's earlier chown.
USER postgres

# Over TCP on purpose: during first-run initialisation the entrypoint's temporary server listens
# on the unix socket only, so a socket check would report ready before the real server is up.
HEALTHCHECK --interval=10s --timeout=5s --start-period=30s --retries=5 \
  CMD pg_isready -h 127.0.0.1 -q || exit 1
