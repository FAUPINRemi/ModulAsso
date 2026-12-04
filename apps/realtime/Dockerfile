# Service temps réel (socket.io). Image minimale, utilisateur non root, dépendances de prod seules.
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force

FROM node:22-alpine AS run
WORKDIR /app
ENV NODE_ENV=production PORT=3001
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src/serveur.js src/jeton.js ./src/
USER node
EXPOSE 3001
CMD ["node", "src/serveur.js"]
