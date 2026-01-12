# Profile Edit System - Single Source of Truth Implementation

## Changes Made

### 1. Frontend Profile Edits Fixed

**VendorProfile.tsx**
- Changed `upsert()` to `update()` for vendor_profiles table
- Now uses: `supabase.from('vendor_profiles').update({...}).eq('user_id', userId)`
- Ensures profiles can only be edited, not created from UI

**RiderProfile.tsx**  
- Changed `upsert()` to `update()` for rider_profiles table
- Now uses: `supabase.from('rider_profiles').update({...}).eq('user_id', userId)`
- Ensures profiles can only be edited, not created from UI

### 2. Single Source of Truth - Admin Function

**Created: `admin_change_user_role()` function**
- Location: `sql/admin_change_user_role.sql` and `sql/admin_functions.sql`
- Only this function can create new profiles
- Requires admin permissions
- Creates vendor_profiles or rider_profiles based on role change

**Function signature:**
```sql
admin_change_user_role(
  target_user_id uuid,
  new_role text,
  admin_user_id uuid
)
```

### 3. Service Layer Updates

**accountCreationService.ts**
- Removed direct `insert()` calls to profile tables
- Now uses `admin_change_user_role()` function for profile creation
- Maintains controlled approval workflow

**userService.ts**
- Updated to use correct parameter names for `admin_change_user_role()`
- Ensures role changes go through admin function

## Benefits

1. **Single Source of Truth**: Only `admin_change_user_role()` creates profiles
2. **No UI Profile Creation**: Frontend can only edit existing profiles
3. **No Trigger Dependencies**: Profile creation is explicit and controlled
4. **Admin Control**: All profile creation requires admin approval
5. **Data Integrity**: Prevents duplicate or orphaned profiles

## Implementation Notes

- Profile edits in UI will fail if profile doesn't exist (by design)
- Profiles must be created through admin approval process
- All profile creation is logged and auditable
- Maintains backward compatibility for existing profiles