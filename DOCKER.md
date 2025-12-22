# Channel-0 Docker Deployment Guide

## Quick Start

### 1. Build and Run with Docker Compose (Recommended)

```bash
# On your server
cd ~/GenesisGate

# Build and start
docker-compose up -d

# View logs
docker-compose logs -f channel0

# Stop
docker-compose down
```

### 2. Build and Run with Docker

```bash
# Build image
docker build -t channel0:latest .

# Run container
docker run -d \
  --name channel0 \
  -p 3001:3001 \
  -v $(pwd)/data/db:/app/data/db \
  -e JWT_SECRET=your-secret-key \
  --restart unless-stopped \
  channel0:latest

# View logs
docker logs -f channel0

# Stop
docker stop channel0
docker rm channel0
```

## Environment Variables

Create a `.env` file:

```env
JWT_SECRET=your-super-secret-jwt-key-change-this
NODE_ENV=production
PORT=3001
```

## Accessing the Application

- **Direct**: http://84.247.133.76:3001
- **With Nginx**: Configure reverse proxy (see nginx.conf)

## Docker Commands

```bash
# View running containers
docker ps

# View logs
docker logs -f channel0

# Restart
docker restart channel0

# Stop
docker stop channel0

# Remove
docker rm channel0

# Rebuild after code changes
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

## Updating the Application

```bash
cd ~/GenesisGate
git pull origin main
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

## Troubleshooting

### Container won't start
```bash
docker logs channel0
```

### Port already in use
```bash
# Check what's using port 3001
sudo netstat -tulpn | grep 3001

# Stop PM2 process if running
pm2 stop channel0
pm2 delete channel0
```

### Database issues
```bash
# Backup database
cp data/db/channel0.db data/db/channel0.db.backup

# Reset database (will lose data!)
rm data/db/channel0.db
docker restart channel0
```

## Production Checklist

- [ ] Set strong JWT_SECRET in .env
- [ ] Configure firewall (ufw allow 3001/tcp)
- [ ] Set up Nginx reverse proxy (optional)
- [ ] Configure SSL certificate (optional)
- [ ] Set up automatic backups for data/db/
- [ ] Configure Docker to start on boot

## Benefits of Docker Deployment

✅ **No npm install issues** - Everything pre-built in container
✅ **Isolated environment** - Won't conflict with other apps
✅ **Easy updates** - Just rebuild and restart
✅ **Portable** - Works on any server with Docker
✅ **Resource efficient** - Alpine Linux base image
