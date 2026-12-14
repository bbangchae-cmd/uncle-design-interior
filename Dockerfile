FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY public public
COPY src src
COPY index.html vite.config.js ./
RUN npm run build && npm prune --omit=dev

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production PORT=5173 DATA_DIR=/app/data
COPY --from=build /app/dist dist
COPY --from=build /app/node_modules node_modules
COPY package.json server.js requests.js ./
COPY src/model.js src/model.js
RUN mkdir data && chown node:node data
USER node
EXPOSE 5173
CMD ["node","server.js"]
