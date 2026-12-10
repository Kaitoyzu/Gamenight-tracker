# Production image: builds the frontend and runs the API, which also serves dist/.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=8080 STATIC_DIR=/app/dist
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY server ./server
COPY src/domain ./src/domain
COPY --from=build /app/dist ./dist
USER node
EXPOSE 8080
CMD ["node", "--import", "tsx", "server/index.ts"]
