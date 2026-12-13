# ---- Stage 1: build the React app ----
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
# Vite settings are baked in at build time
ARG VITE_SHOW_DEMO="false"
ENV VITE_SHOW_DEMO=$VITE_SHOW_DEMO
RUN npm run build

# ---- Stage 2: serve it with the Node.js web server (web-server/) ----
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev
COPY web-server ./web-server
COPY --from=build /app/dist ./dist
# Do not run the server as root
USER node
EXPOSE 8080
CMD ["node", "web-server/start.js"]
