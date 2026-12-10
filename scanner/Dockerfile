# Scanner worker image: Node + YARA. Build context is ./web.
FROM node:24-bookworm-slim
RUN apt-get update \
 && apt-get install -y --no-install-recommends yara ca-certificates python3 make g++ \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
COPY prisma ./prisma
COPY prisma.config.ts tsconfig.json ./
# prisma.config.ts requires DATABASE_URL; generate doesn't connect, so a placeholder is fine at build time.
RUN npm ci --ignore-scripts && npm rebuild better-sqlite3 \
 && DATABASE_URL="file:/tmp/build-placeholder.db" npx prisma generate
COPY src ./src
COPY scanner ./scanner
ENV YARA_RULES=/app/scanner/rules/index.yar
# Run unprivileged; uploads are never executed here.
USER node
CMD ["npx", "tsx", "scanner/worker.ts"]
