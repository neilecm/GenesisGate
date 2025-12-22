#!/bin/bash

# Channel-0 Multi-Tenant Deployment Script
# Server: 84.247.133.76
# User: neil

echo "🚀 Deploying Channel-0 Multi-Tenant Platform..."

# 1. Clone or update repository
echo "📦 Cloning/updating repository..."
if [ -d "GenesisGate" ]; then
    cd GenesisGate
    git pull origin main
    cd ..
else
    git clone https://github.com/neilecm/GenesisGate.git
fi

cd GenesisGate

# 2. Install dependencies
echo "📥 Installing dependencies..."
pnpm install

# 3. Build application
echo "🔨 Building application..."
pnpm build

# 4. Create data directories
echo "📁 Creating data directories..."
mkdir -p data/db data/temp

# 5. Set up environment variables (optional)
echo "⚙️  Setting up environment..."
if [ ! -f ".env" ]; then
    cat > .env << 'EOF'
NODE_ENV=production
PORT=3001
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
EOF
    echo "Created .env file - IMPORTANT: Update JWT_SECRET!"
fi

# 6. Stop existing PM2 process if running
echo "🛑 Stopping existing process..."
pm2 stop channel0 2>/dev/null || true
pm2 delete channel0 2>/dev/null || true

# 7. Start application with PM2
echo "▶️  Starting application with PM2..."
pm2 start dist/server/index.js --name channel0 --time

# 8. Save PM2 configuration
echo "💾 Saving PM2 configuration..."
pm2 save

# 9. Set up PM2 to start on boot
echo "🔄 Setting up PM2 startup..."
pm2 startup

# 10. Show status
echo ""
echo "✅ Deployment complete!"
echo ""
echo "📊 Application Status:"
pm2 status

echo ""
echo "📝 Logs:"
echo "  View logs: pm2 logs channel0"
echo "  Monitor: pm2 monit"
echo ""
echo "🌐 Application should be running at:"
echo "  http://84.247.133.76:3001"
echo ""
echo "⚠️  IMPORTANT NEXT STEPS:"
echo "1. Update JWT_SECRET in .env file"
echo "2. Configure Nginx reverse proxy (optional)"
echo "3. Set up SSL certificate (optional)"
echo ""
