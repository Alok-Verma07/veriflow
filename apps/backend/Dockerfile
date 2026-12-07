FROM mcr.microsoft.com/playwright:v1.50.0-noble

# Install Trivy CLI for container/filesystem/repo security scans
RUN apt-get update && apt-get install -y wget apt-transport-https gnupg lsb-release && \
    wget -qO - https://aquasecurity.github.io/trivy-repo/deb/public.key | gpg --dearmor -o /usr/share/keyrings/trivy.gpg && \
    echo "deb [signed-by=/usr/share/keyrings/trivy.gpg] https://aquasecurity.github.io/trivy-repo/deb generic main" > /etc/apt/sources.list.d/trivy.list && \
    apt-get update && apt-get install -y trivy && \
    rm -rf /var/lib/apt/lists/*

# k6 (load testing) from Grafana's apt repo
RUN gpg --no-default-keyring --keyring /usr/share/keyrings/k6-archive-keyring.gpg \
      --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D69 && \
    echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" > /etc/apt/sources.list.d/k6.list && \
    apt-get update && apt-get install -y k6 && \
    rm -rf /var/lib/apt/lists/*

# Semgrep (static code analysis) in its own virtualenv, plus git to clone the repos it scans
RUN apt-get update && apt-get install -y --no-install-recommends git python3 python3-venv && \
    python3 -m venv /opt/semgrep && /opt/semgrep/bin/pip install --no-cache-dir semgrep && \
    ln -s /opt/semgrep/bin/semgrep /usr/local/bin/semgrep && \
    rm -rf /var/lib/apt/lists/*
ENV SEMGREP_SEND_METRICS=off

# OWASP ZAP runs as its own service (see docker-compose.yml); the worker calls its API.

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