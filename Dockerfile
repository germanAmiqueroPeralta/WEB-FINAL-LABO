# Etapa 1: compila la aplicación Angular
FROM node:20-alpine AS build
WORKDIR /app
# Primero solo los package*.json: si no cambian, Docker reutiliza la capa de npm ci
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Etapa 2: solo Nginx y los archivos estáticos (sin Node ni node_modules)
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/farmastock/browser /usr/share/nginx/html
EXPOSE 80
