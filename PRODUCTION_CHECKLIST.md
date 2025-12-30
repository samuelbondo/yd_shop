# Production Deployment Checklist

## 1. Database Setup
- [ ] Run `production_rls.sql` in Supabase SQL Editor
- [ ] Run `reviews_setup.sql` if using review system
- [ ] Verify all tables have proper RLS policies
- [ ] Test signup/login functionality

## 2. Supabase Configuration
- [ ] Set up custom domain in Supabase Dashboard
- [ ] Configure email templates (disable confirmation for now)
- [ ] Set up proper CORS origins
- [ ] Configure rate limiting
- [ ] Set up database backups

## 3. Environment Variables
- [ ] Copy `.env.example` to `.env`
- [ ] Fill in production Supabase URL and keys
- [ ] Set production app URL and contact info
- [ ] Configure payment details

## 4. Security
- [ ] Enable HTTPS only
- [ ] Set secure headers
- [ ] Configure CSP (Content Security Policy)
- [ ] Review and test all RLS policies
- [ ] Set up monitoring and logging

## 5. Performance
- [ ] Enable Vite build optimizations
- [ ] Configure CDN for static assets
- [ ] Set up image optimization
- [ ] Enable gzip compression
- [ ] Test mobile performance

## 6. Monitoring
- [ ] Set up error tracking (Sentry)
- [ ] Configure analytics
- [ ] Set up uptime monitoring
- [ ] Create health check endpoint

## 7. Testing
- [ ] Test all user flows (signup, login, orders, payments)
- [ ] Test on mobile devices
- [ ] Test with slow network
- [ ] Verify email notifications work
- [ ] Test payment flows

## 8. Launch
- [ ] Deploy to production
- [ ] Update DNS records
- [ ] Test production deployment
- [ ] Monitor for errors
- [ ] Announce launch