# Vendor Account Creation Workflow

## Overview
Vendors apply without creating an account. When approved, they receive a link to create their account with the email they provided during application.

## Workflow Steps

### 1. Vendor Application (No Account Required)
- Vendor fills application form with personal and business details
- Application stored with `user_id = null` (anonymous application)
- Application status: `pending`

### 2. Admin Reviews Application
- Admin sees application in VendorApplicationManagement
- Admin can approve or reject application

### 3. Application Approval Process
**When admin approves:**
- System generates unique token with 24-hour expiration
- Token stored in `account_creation_tokens` table
- Account creation link sent to vendor's email: `/create-account?token=xyz`
- Application status: `approved`

**When admin rejects:**
- Application status: `rejected`
- Rejection reason stored

### 4. Vendor Account Creation
- Vendor clicks link and lands on CreateAccountPage
- System verifies token (valid, not used, not expired)
- Vendor creates password for their email
- System creates:
  - Supabase Auth user account
  - User record in `users` table
  - Vendor profile in `vendor_profiles` table
- Token marked as `used = true`

### 5. Vendor Login
- Vendor can now login with email/password
- Access to vendor dashboard and features

## Database Changes

### New Table: `account_creation_tokens`
```sql
CREATE TABLE account_creation_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  token TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  application_id UUID NOT NULL,
  application_type TEXT NOT NULL CHECK (application_type IN ('vendor', 'rider')),
  used BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Modified Tables:
- `vendor_applications.user_id` → nullable (allows anonymous applications)
- `rider_applications.user_id` → nullable (allows anonymous applications)

## Security Features

### Token Security:
- Unique random tokens
- 24-hour expiration
- Single-use only
- Email-specific

### RLS Policies:
- Public token verification (for account creation)
- Admin-only token creation
- Anonymous application submission

## Files Modified/Created

### New Files:
- `CreateAccountPage.tsx` - Account creation interface
- `account-creation-tokens.sql` - Database table
- `fix-anonymous-applications.sql` - Database updates

### Modified Files:
- `VendorApplicationManagement.tsx` - Updated approval process
- `ApplicationPages.tsx` - Removed auth requirement
- `AppLayout.tsx` - Added create-account routing
- `all_db.sql` - Added new table and policies

## Admin Experience

### Application Review:
1. See vendor's full name and details
2. Click "Approve" → System shows account creation link
3. Admin copies link and sends to vendor via email
4. Application marked as approved

### Account Creation Link Format:
```
https://yoursite.com/create-account?token=abc123xyz789
```

## Vendor Experience

### Application:
1. Fill form without creating account
2. Submit application
3. Wait for approval email

### Account Creation:
1. Receive email with account creation link
2. Click link → Redirected to create account page
3. Set password for their email
4. Account created → Redirect to login

### Login:
1. Use email from application + chosen password
2. Access vendor dashboard

## Benefits

1. **Simplified Application**: No account creation barrier
2. **Secure Process**: Token-based account creation
3. **Email Verification**: Ensures valid email addresses
4. **Admin Control**: Manual approval process
5. **Clean Database**: No orphaned accounts from rejected applications

## Error Handling

### Invalid/Expired Tokens:
- Clear error message
- Redirect to home page

### Account Creation Failures:
- Detailed error messages
- Form stays populated for retry

### Duplicate Accounts:
- Supabase Auth prevents duplicate emails
- Clear error message if email already exists

This workflow ensures a secure, controlled vendor onboarding process while maintaining a smooth user experience.