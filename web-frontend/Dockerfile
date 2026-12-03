# ================================================================
# Dockerfile — FARMAGRO Frontend (React + Vite + TypeScript)
# Multi-stage: Build con Node.js 20, Serve con nginx-unprivileged
# Puerto: 8080 (no-root, compatible con Kubernetes securityContext)
# ================================================================

# ── FASE 1: Build de la aplicación React ────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

# Instalar dependencias aprovechando cache de capas
COPY package*.json ./
RUN npm ci --silent

# Copiar el código fuente y compilar
COPY . .
RUN npm run build

# ── FASE 2: Servidor Web Nginx de Producción (no-root) ──────────
FROM nginxinc/nginx-unprivileged:1.27-alpine

# Copiar archivos compilados al directorio de contenido estático
COPY --from=builder /app/dist /usr/share/nginx/html

# Copiar configuración de Nginx
# nginx fills in this template at start (see the variables at the top of the file).
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
ENV NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1 \
    ANALYTICS_UPSTREAM=http://farmagro-analitico:8000 \
    BACKEND_UPSTREAM=http://farmagro-backend:8080

# nginx-unprivileged corre en puerto 8080 por defecto (usuario no-root UID 101)
EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]
