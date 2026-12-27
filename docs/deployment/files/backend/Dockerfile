# 1) TypeScript build
FROM node:24-slim AS build
WORKDIR /app
RUN npm install -g pnpm@10.33.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --ignore-scripts
COPY . .
RUN pnpm build
RUN pnpm prune --prod --ignore-scripts

# 2) Small final image
FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=prod
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
RUN mkdir logs && chown node:node logs
USER node
EXPOSE 5600
CMD ["node", "dist/src/server.js"]
