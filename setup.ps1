# Smart Cake Order Reminder & Booking System - Setup Script
# Run this script after installing Node.js (https://nodejs.org)

Write-Host "🎂 Smart Cake Order Reminder System - Setup" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan

$BASE = Split-Path -Parent $MyInvocation.MyCommand.Path

# 1. Install backend dependencies
Write-Host "`n📦 Installing backend dependencies..." -ForegroundColor Yellow
Set-Location "$BASE\backend"
npm install
if ($LASTEXITCODE -ne 0) { Write-Host "❌ Backend install failed" -ForegroundColor Red; exit 1 }
Write-Host "✅ Backend dependencies installed" -ForegroundColor Green

# 2. Install frontend dependencies
Write-Host "`n📦 Installing frontend dependencies..." -ForegroundColor Yellow
Set-Location "$BASE\frontend"
npm install
if ($LASTEXITCODE -ne 0) { Write-Host "❌ Frontend install failed" -ForegroundColor Red; exit 1 }
Write-Host "✅ Frontend dependencies installed" -ForegroundColor Green

# 3. Install tailwindcss
Write-Host "`n🎨 Installing Tailwind CSS..." -ForegroundColor Yellow
npm install -D tailwindcss postcss autoprefixer
if ($LASTEXITCODE -ne 0) { Write-Host "⚠️ Tailwind install failed - continuing anyway" -ForegroundColor Yellow }

Write-Host "`n✅ Setup complete!" -ForegroundColor Green
Write-Host "`nTo start the application:" -ForegroundColor Cyan
Write-Host "  1. Backend: cd backend && npm run dev" -ForegroundColor White
Write-Host "  2. Frontend: cd frontend && npm start" -ForegroundColor White
Write-Host "`nAdmin Login: admin@cakeshop.com / admin123" -ForegroundColor Green
