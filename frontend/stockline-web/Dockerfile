# 1. Étape de build (Compilation)
FROM node:20-alpine AS build
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# 2. Étape de production (Serveur Web Nginx)
FROM nginx:stable-alpine AS final

# Copie la configuration personnalisée pour le routing React
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copie les fichiers compilés (dist) vers le dossier Nginx
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
