# Builds the Angular app, then serves the static files with unprivileged nginx on the port in $PORT.
# nginx answers /healthz itself, and sends every other unknown path to index.html for Angular's router.
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx ng build

FROM nginxinc/nginx-unprivileged:1.27-alpine
ENV PORT=8080
COPY deploy/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist/babbelonstart-cli/browser /usr/share/nginx/html
