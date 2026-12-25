FROM node:26-trixie-slim AS base

WORKDIR /app

RUN npm install -g pnpm@12

EXPOSE 3000

CMD ["pnpm", "run", "dev"]

FROM base AS dev

RUN apt-get update && apt-get install -y --no-install-recommends git openssh-client \
    && rm -rf /var/lib/apt/lists/* \
    && npm install -g @infisical/cli

FROM base AS prod
