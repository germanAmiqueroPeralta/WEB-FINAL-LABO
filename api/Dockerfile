FROM node:20-alpine
WORKDIR /app
COPY api/package*.json ./
RUN npm ci
COPY shared ./shared
COPY api/server.ts ./api/server.ts
EXPOSE 3000
CMD ["npx", "tsx", "api/server.ts"]
