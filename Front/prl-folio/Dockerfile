# Étape 1 : compilation du site (rendu serveur) avec Node.
# Angular 22.3 demande Node ^22.22.3 : la 22.23 (même version que sur le PC de développement) convient.
FROM node:22.23-alpine AS compilation
WORKDIR /app
ENV NG_CLI_ANALYTICS=false
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npx ng build

# Étape 2 : le serveur Node qui rend les pages. Seul dist/ est copié : le serveur produit par Angular
# embarque ses dépendances (express compris), ni node_modules ni sources dans l'image finale.
FROM node:22.23-alpine
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=4000
COPY --from=compilation --chown=node:node /app/dist ./dist
USER node
EXPOSE 4000
# Sonde sur un fichier statique : « / » ferait un rendu complet (appels à l'API) toutes les 30 s
# et déclarerait le site malade dès que l'API est arrêtée.
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -q --spider http://localhost:4000/favicon.ico || exit 1
CMD ["node","dist/prl-folio/server/server.mjs"]
