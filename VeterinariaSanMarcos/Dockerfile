# ---------- Etapa 1: compilar con Vite ----------
FROM node:22-alpine AS build
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# URLs de los microservicios (las usa el NAVEGADOR, por eso son localhost)
ARG VITE_USUARIO_API_URL=http://localhost:8081/api
ARG VITE_CONTACTO_API_URL=http://localhost:8082/api
ARG VITE_SHOP_API_URL=http://localhost:8083/api
ARG VITE_VETERINARIA_API_URL=http://localhost:8084/api
ENV VITE_USUARIO_API_URL=$VITE_USUARIO_API_URL \
    VITE_CONTACTO_API_URL=$VITE_CONTACTO_API_URL \
    VITE_SHOP_API_URL=$VITE_SHOP_API_URL \
    VITE_VETERINARIA_API_URL=$VITE_VETERINARIA_API_URL

RUN npm run build

# ---------- Etapa 2: servir con nginx ----------
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
