#!/bin/bash

echo "🚀 Building YD Shop for Production..."

# Clean previous builds
rm -rf dist/

# Install dependencies
npm ci

# Build for production
npm run build

# Check build size
echo "📦 Build completed. Checking bundle size..."
du -sh dist/

echo "✅ Production build ready in ./dist/"
echo "🌐 Deploy the ./dist/ folder to your hosting provider"