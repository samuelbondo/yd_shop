# Vercel Environment Variables Setup Guide

## How to Configure Environment Variables in Vercel Dashboard

### Step 1: Access Vercel Dashboard
1. Go to [vercel.com](https://vercel.com) and sign in
2. Navigate to your project: `ecommerce-students-market`

### Step 2: Configure Environment Variables
1. Click on your project name
2. Go to **Settings** tab
3. Click **Environment Variables** in the sidebar
4. Add the following variables:

#### Required Environment Variables:
```
VITE_SUPABASE_URL = https://mjopdcgjmjmvnabsoedf.supabase.co
VITE_SUPABASE_ANON_KEY = eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1qb3BkY2dqbWptdm5hYnNvZWRmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjY0ODY4MjIsImV4cCI6MjA4MjA2MjgyMn0.G0nqRJRl8Iay8X0O2Bsv7AiXA6jr6X6XMsJbYg5KBp8
VITE_APP_URL = https://ecommerce-students-market.vercel.app
```

### Step 3: Set Environment Scope
For each variable:
- **Environment**: Select `Production`, `Preview`, and `Development`
- **Git Branch**: Leave empty (applies to all branches)

### Step 4: Deploy
After adding all variables:
1. Go to **Deployments** tab
2. Click **Redeploy** on the latest deployment
3. Select **Use existing Build Cache** and click **Redeploy**

## Why This is More Secure

### ❌ Before (Insecure):
- Credentials visible in source code
- Exposed in Git repository
- Anyone with repo access sees secrets
- CWE-798 security vulnerability

### ✅ After (Secure):
- Credentials stored in Vercel's secure vault
- Not visible in source code or Git
- Only accessible to authorized team members
- Follows security best practices

## Verification
After deployment, check that environment variables are working:
1. Open browser developer tools
2. Check Network tab for API calls to Supabase
3. Verify the app connects successfully

## Local Development
For local development, use `.env.local`:
```bash
VITE_SUPABASE_URL=https://mjopdcgjmjmvnabsoedf.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1qb3BkY2dqbWptdm5hYnNvZWRmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjY0ODY4MjIsImV4cCI6MjA4MjA2MjgyMn0.G0nqRJRl8Iay8X0O2Bsv7AiXA6jr6X6XMsJbYg5KBp8
VITE_APP_URL=http://localhost:5173
```

Make sure `.env.local` is in `.gitignore` to keep it secure.