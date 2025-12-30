# 🔒 Supabase Configuration Checklist for Production

## ✅ **AUTHENTICATION SETTINGS**

### **1. Email Templates Configuration**
Navigate to: `Authentication > Email Templates`

#### **Confirm Signup Template:**
```html
<h2>Confirm your signup</h2>
<p>Follow this link to confirm your account:</p>
<p><a href="{{ .ConfirmationURL }}">Confirm your account</a></p>
```
- ✅ Use `{{ .ConfirmationURL }}` (NOT manual token handling)
- ✅ Redirect URL: `https://ecommerce-students-market.vercel.app/signup`

#### **Reset Password Template:**
```html
<h2>Reset your password</h2>
<p>Follow this link to reset your password:</p>
<p><a href="{{ .RecoveryURL }}">Reset password</a></p>
```
- ✅ Use `{{ .RecoveryURL }}` (NOT manual token handling)
- ✅ Redirect URL: `https://ecommerce-students-market.vercel.app/forgot-password`

#### **Magic Link Template (OTP):**
```html
<h2>Your login code</h2>
<p>Enter this code to sign in: <strong>{{ .Token }}</strong></p>
<p>This code expires in 10 minutes.</p>
```
- ✅ Use `{{ .Token }}` for OTP codes only
- ✅ No redirect URL needed for OTP

### **2. URL Configuration**
Navigate to: `Authentication > URL Configuration`

#### **Site URL:**
```
https://ecommerce-students-market.vercel.app
```

#### **Redirect URLs (Whitelist):**
```
https://ecommerce-students-market.vercel.app/signup
https://ecommerce-students-market.vercel.app/login
https://ecommerce-students-market.vercel.app/forgot-password
https://ecommerce-students-market.vercel.app/change-email
```

### **3. Auth Providers**
- ✅ **Email**: Enabled
- ✅ **Email OTP**: Enabled (for magic link login)
- ❌ **Social Providers**: Disabled (unless needed)

### **4. Security Settings**
- ✅ **Enable email confirmations**: ON
- ✅ **Enable phone confirmations**: OFF (unless using phone auth)
- ✅ **JWT expiry**: 3600 seconds (1 hour)
- ✅ **Refresh token rotation**: ON
- ✅ **Reuse interval**: 10 seconds

## ✅ **DATABASE POLICIES (RLS)**

### **Users Table Policies:**
```sql
-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Users can read their own data
CREATE POLICY "Users can view own profile" ON users
FOR SELECT USING (auth.uid() = id);

-- Users can update their own data
CREATE POLICY "Users can update own profile" ON users
FOR UPDATE USING (auth.uid() = id);

-- Admin can read all users
CREATE POLICY "Admin can view all users" ON users
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM users 
    WHERE id = auth.uid() AND role = 'admin'
  )
);
```

### **Other Tables:**
- ✅ Ensure all tables have appropriate RLS policies
- ✅ Test policies with different user roles
- ✅ Verify admin access works correctly

## ✅ **ENVIRONMENT VARIABLES**

### **Production Environment (.env.production):**
```bash
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key_here
VITE_APP_URL=https://ecommerce-students-market.vercel.app
VITE_EMAIL_VERIFICATION_REQUIRED=true
VITE_OTP_LOGIN_ENABLED=true
```

### **Vercel Environment Variables:**
Set these in Vercel Dashboard > Project > Settings > Environment Variables:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_APP_URL`
- `VITE_EMAIL_VERIFICATION_REQUIRED`
- `VITE_OTP_LOGIN_ENABLED`

## ✅ **TESTING CHECKLIST**

### **Email Authentication Flow:**
1. ✅ **Signup**: Register → Email sent → Click link → Account confirmed
2. ✅ **Login**: Email + Password → Dashboard redirect
3. ✅ **Password Reset**: Email → Reset link → New password → Login
4. ✅ **Email Change**: Profile → New email → Confirmation → Updated

### **OTP Authentication Flow:**
1. ✅ **OTP Request**: Email → Code sent → Email received
2. ✅ **OTP Verify**: Enter code → Login successful → Dashboard redirect
3. ✅ **OTP Resend**: Request new code → New email sent

### **Error Handling:**
1. ✅ **Invalid credentials**: User-friendly error message
2. ✅ **Expired tokens**: Clear error and redirect to login
3. ✅ **Invalid OTP**: Clear error message
4. ✅ **Network errors**: Graceful fallback

### **Security Testing:**
1. ✅ **RLS Policies**: Test with different user roles
2. ✅ **Token Validation**: Ensure tokens expire correctly
3. ✅ **Session Management**: Test refresh token rotation
4. ✅ **CORS**: Verify only allowed origins can access

## ✅ **PRODUCTION DEPLOYMENT**

### **Pre-Deployment:**
1. ✅ All environment variables set in Vercel
2. ✅ Supabase redirect URLs updated to production domain
3. ✅ Email templates tested and working
4. ✅ Database policies tested with real users

### **Post-Deployment:**
1. ✅ Test complete signup flow in production
2. ✅ Test login with password in production
3. ✅ Test OTP login in production
4. ✅ Test password reset in production
5. ✅ Verify email delivery (check spam folders)
6. ✅ Test on mobile devices

### **Monitoring:**
1. ✅ Set up Supabase monitoring alerts
2. ✅ Monitor authentication success/failure rates
3. ✅ Track email delivery rates
4. ✅ Monitor for suspicious login attempts

## 🚨 **COMMON PITFALLS TO AVOID**

1. ❌ **Don't hardcode URLs** - Use environment variables
2. ❌ **Don't mix OTP with password reset** - Keep them separate
3. ❌ **Don't manually handle tokens** - Use Supabase's built-in methods
4. ❌ **Don't forget RLS policies** - Test thoroughly
5. ❌ **Don't skip email testing** - Test in production environment
6. ❌ **Don't ignore CORS** - Ensure proper domain configuration

## 📞 **SUPPORT CONTACTS**

- **Technical Issues**: support@youngdevsmarket.rw
- **Supabase Support**: https://supabase.com/support
- **Vercel Support**: https://vercel.com/support

---

## ✅ **VERIFICATION COMPLETE**

Once all items are checked:
- [ ] All authentication flows tested in production
- [ ] Email delivery confirmed working
- [ ] Security policies verified
- [ ] Error handling tested
- [ ] Mobile compatibility confirmed

**Status: Ready for Production** 🚀