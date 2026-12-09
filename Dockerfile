# Stage 1: Build React application
FROM node:22-alpine AS build

WORKDIR /app

COPY package*.json ./

# Verify build environment
RUN node --version && npm --version

# Install locked dependencies and enforce security gate
RUN npm ci --no-audit --no-fund
RUN npm audit --audit-level=moderate

COPY . .

RUN npm run build


# Stage 2: Nginx production runtime
FROM nginx:alpine

# Apply available OS security updates
RUN apk upgrade --no-cache

COPY nginx.conf /etc/nginx/conf.d/default.conf

COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 3000

CMD ["nginx", "-g", "daemon off;"]
