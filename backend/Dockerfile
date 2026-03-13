# --- Build Stage ---
FROM node:20-slim AS builder

WORKDIR /app

# Install build dependencies
RUN apt-get update && apt-get install -y \
    python3 \
    make \
    g++ \
    && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

# --- Production Stage ---
FROM node:20-slim

WORKDIR /app

# Install production dependencies: FFmpeg and Python (for edge-tts)
RUN apt-get update && apt-get install -y \
    ffmpeg \
    python3 \
    python3-pip \
    && rm -rf /var/lib/apt/lists/*

# Install edge-tts globally so it's available for the backend
RUN pip3 install edge-tts --break-system-packages

COPY --from=builder /app/package*.json ./
RUN npm install --only=production

COPY --from=builder /app/dist ./dist
# Note: public assets for videos are usually better handled via volumes or S3,
# but we'll copy them if they exist in the src
COPY --from=builder /app/public ./public

# Setup directories for temp files
RUN mkdir -p temp_shorts_jobs temp_shorts_render

ENV NODE_ENV=production
ENV PORT=3001

EXPOSE 3001

CMD ["npm", "run", "start:prod"]
