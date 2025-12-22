# Channel-0 Multi-Tenant Platform - Deployment Guide

## Quick Deploy

### Option 1: Automated Deployment (Recommended)

1. **Copy deployment script to server:**
   ```bash
   scp deploy.sh neil@84.247.133.76:~/
   ```

2. **SSH into server:**
   ```bash
   ssh neil@84.247.133.76
   ```

3. **Run deployment script:**
   ```bash
   chmod +x deploy.sh
   ./deploy.sh
   ```

### Option 2: Manual Deployment

SSH into your server and run these commands:

```bash
# 1. Clone repository
git clone https://github.com/neilecm/GenesisGate.git
cd GenesisGate

# 2. Install dependencies
pnpm install

# 3. Build application
pnpm build

# 4. Create data directories
mkdir -p data/db data/temp

# 5. Create environment file
cat > .env << 'EOF'
NODE_ENV=production
PORT=3001
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
EOF

# 6. Install PM2 (if not installed)
npm install -g pm2

# 7. Start application
pm2 start dist/server/index.js --name channel0
pm2 save
pm2 startup

# 8. Check status
pm2 status
pm2 logs channel0
```

---

## Server Configuration

### Environment Variables

Create `.env` file in the project root:

```env
NODE_ENV=production
PORT=3001
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
```

**⚠️ IMPORTANT:** Change `JWT_SECRET` to a secure random string!

Generate a secure secret:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### PM2 Commands

```bash
# Start application
pm2 start dist/server/index.js --name channel0

# Stop application
pm2 stop channel0

# Restart application
pm2 restart channel0

# View logs
pm2 logs channel0

# Monitor
pm2 monit

# Save configuration
pm2 save

# Setup auto-start on boot
pm2 startup
```

---

## Nginx Configuration (Optional)

### 1. Install Nginx

```bash
sudo apt update
sudo apt install nginx
```

### 2. Create Nginx configuration

```bash
sudo nano /etc/nginx/sites-available/channel0
```

Copy the contents from `nginx.conf` file.

### 3. Enable site

```bash
sudo ln -s /etc/nginx/sites-available/channel0 /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### 4. Configure Firewall

```bash
sudo ufw allow 'Nginx Full'
sudo ufw allow 3001/tcp  # If accessing directly
```

---

## SSL Certificate (Optional but Recommended)

### Using Let's Encrypt (Certbot)

```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx

# Get certificate
sudo certbot --nginx -d channel0.yourdomain.com

# Auto-renewal is set up automatically
# Test renewal:
sudo certbot renew --dry-run
```

---

## Accessing the Application

### Direct Access (Port 3001)
```
http://84.247.133.76:3001
```

### Via Nginx (Port 80/443)
```
http://channel0.yourdomain.com
https://channel0.yourdomain.com  # After SSL setup
```

---

## Updating the Application

```bash
cd ~/GenesisGate
git pull origin main
pnpm install
pnpm build
pm2 restart channel0
```

---

## Troubleshooting

### Check if application is running
```bash
pm2 status
pm2 logs channel0
```

### Check port availability
```bash
sudo netstat -tulpn | grep 3001
```

### Check database
```bash
ls -la ~/GenesisGate/data/db/
```

### Restart everything
```bash
pm2 restart channel0
# or
pm2 delete channel0
pm2 start dist/server/index.js --name channel0
```

### View application logs
```bash
pm2 logs channel0 --lines 100
```

---

## Security Checklist

- [ ] Change JWT_SECRET in .env
- [ ] Set up firewall (ufw)
- [ ] Configure Nginx reverse proxy
- [ ] Install SSL certificate
- [ ] Set up automatic backups for database
- [ ] Configure fail2ban (optional)
- [ ] Enable PM2 startup on boot

---

## Database Backup

```bash
# Backup database
cp ~/GenesisGate/data/db/channel0.db ~/backups/channel0-$(date +%Y%m%d).db

# Restore database
cp ~/backups/channel0-YYYYMMDD.db ~/GenesisGate/data/db/channel0.db
pm2 restart channel0
```

---

## Support

For issues or questions:
- Check logs: `pm2 logs channel0`
- Check server status: `pm2 status`
- Repository: https://github.com/neilecm/GenesisGate
