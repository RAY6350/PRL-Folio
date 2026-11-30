# Étape 1 : compilation du site (pages pré-rendues) avec Node.
# Angular 22.3 demande Node ^22.22.3 : la 22.23 (même version que sur le PC de développement) convient.
FROM node:22.23-alpine AS compilation
WORKDIR /app
ENV NG_CLI_ANALYTICS=false
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npx ng build

# Étape 2 : un nginx minimal qui sert les fichiers produits (ni Node ni sources dans l'image finale).
FROM nginx:1.27-alpine
COPY nginx/site.conf /etc/nginx/conf.d/default.conf
COPY --from=compilation /app/dist/prl-folio/browser /usr/share/nginx/html
