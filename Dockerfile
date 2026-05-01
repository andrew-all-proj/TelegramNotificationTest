FROM node:22-alpine AS deps

WORKDIR /app
COPY package*.json ./
RUN npm install

FROM deps AS build

WORKDIR /app
COPY . .
ARG SERVICE
RUN npm run build

FROM node:22-alpine AS runtime

WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm install --omit=dev
COPY --from=build /app/dist ./dist

ARG SERVICE
ENV SERVICE=${SERVICE}
CMD ["sh", "-c", "node dist/apps/${SERVICE}/main.js"]
