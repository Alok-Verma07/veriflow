FROM mcr.microsoft.com/playwright:v1.50.0-noble

# Install Trivy CLI for container/filesystem/repo security scans
RUN apt-get update && apt-get install -y wget apt-transport-https gnupg lsb-release && \
    wget -qO - https://aquasecurity.github.io/trivy-repo/deb/public.key | gpg --dearmor -o /usr/share/keyrings/trivy.gpg && \
    echo "deb [signed-by=/usr/share/keyrings/trivy.gpg] https://aquasecurity.github.io/trivy-repo/deb generic main" > /etc/apt/sources.list.d/trivy.list && \
    apt-get update && apt-get install -y trivy && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy shared contracts and backend manifests
COPY packages/shared ./packages/shared
COPY apps/backend/package*.json ./apps/backend/

WORKDIR /app/apps/backend
RUN npm ci --omit=dev

# Copy backend source
COPY apps/backend/src ./src

ENV NODE_ENV=production
CMD ["node", "src/worker.js"]