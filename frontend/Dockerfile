# --- Étape 1 : build de l'app React (Vite) ---
FROM node:20-alpine AS build
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# VITE_API_URL est inliné dans le bundle au moment du build (Vite ne lit pas les
# variables d'environnement au runtime) : c'est l'URL vue par le NAVIGATEUR, pas par
# le conteneur — donc localhost:8000 (le port publié du backend sur la machine hôte),
# pas "http://backend:8000" (nom de service Docker, injoignable depuis le navigateur).
ARG VITE_API_URL=http://localhost:8000
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

# --- Étape 2 : sert les fichiers statiques ---
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
