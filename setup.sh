#!/bin/bash

# Quick Setup Script for Windborne Tracker

echo "🎈 Setting up Windborne Balloon Tracker..."
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed!"
    echo "Please install Node.js from https://nodejs.org/"
    exit 1
fi

echo "✅ Node.js version: $(node --version)"
echo ""

# Install dependencies
echo "📦 Installing dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Installation failed!"
    exit 1
fi

echo ""
echo "✅ All dependencies installed successfully!"
echo ""
echo "🚀 Next steps:"
echo "   1. Run 'npm run dev' to start development server"
echo "   2. Open http://localhost:3000 in your browser"
echo "   3. Check that the map loads with balloon data"
echo ""
echo "📝 Before deploying:"
echo "   1. Read CUSTOMIZATION.md for personalization tips"
echo "   2. Update submit.sh with your details"
echo "   3. Choose your deployment platform (Vercel recommended)"
echo ""
echo "🎯 Deploy commands:"
echo "   Vercel:  npm install -g vercel && vercel --prod"
echo "   Netlify: npm install -g netlify-cli && netlify deploy --prod --dir=dist"
echo ""
echo "Good luck! 🍀"
