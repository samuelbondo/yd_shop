import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  'https://mjopdcgjmjmvnabsoedf.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1qb3BkY2dqbWptdm5hYnNvZWRmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NjQ4NjgyMiwiZXhwIjoyMDgyMDYyODIyfQ.EwkLH3TQ2miZbk39K2KhM1gyrlNBLTIOLioeyGp6U6c'
);

async function updateAdminEmail() {
  const adminId = '4a9fe7fc-b7bb-4293-bc3a-b132bf8cfce1';
  const newEmail = 'yayeebondo@gmail.com';

  // 1️⃣ Update auth.users
  const { data: authData, error: authError } = await supabase.auth.admin.updateUserById(
    adminId,
    { email: newEmail }
  );

  if (authError) {
    console.error('Error updating email in auth.users:', authError);
    return;
  }

  console.log('✅ auth.users updated:', authData);

  // 2️⃣ Update public.users
  const { data: publicData, error: publicError } = await supabase
    .from('users')
    .update({ email: newEmail })
    .eq('id', adminId);

  if (publicError) {
    console.error('Error updating email in public.users:', publicError);
    return;
  }

  console.log('✅ public.users updated:', publicData);

  console.log(`Admin email successfully updated to ${newEmail}`);
}

updateAdminEmail();
