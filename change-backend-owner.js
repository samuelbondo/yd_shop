import pkg from 'pg';
const { Client } = pkg;

// ===== Supabase DB Connection =====
const client = new Client({
  host: 'mjopdcgjmjmvnabsoedf.supabase.co', // your project host
  database: 'postgres',                     // default database
  user: 'postgres',                         // always 'postgres' for Supabase
  password: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1qb3BkY2dqbWptdm5hYnNvZWRmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NjQ4NjgyMiwiZXhwIjoyMDgyMDYyODIyfQ.EwkLH3TQ2miZbk39K2KhM1gyrlNBLTIOLioeyGp6U6c',   // paste your service role key
  port: 5432,
  ssl: { rejectUnauthorized: false }       // required for Supabase
});

// ===== Functions to change owner =====
const functions = [
  'auto_create_vendor_profile()',
  'create_vendor_profile_on_user_creation()',
  'calculate_vendor_commission()',
  'update_vendor_commissions_updated_at()',
  'create_vendor_order(vendor_id_param uuid, order_data jsonb, order_items jsonb)',
  'approve_vendor_application(application_id uuid, admin_id uuid)',
  'approve_vendor_application(application_id uuid, approval_status text, rejection_reason text)',
  'handle_user_insert()'
];

async function run() {
  await client.connect();
  console.log('🔗 Connected to Supabase DB');

  for (const fn of functions) {
    const sql = `ALTER FUNCTION public.${fn} OWNER TO service_role;`;
    try {
      await client.query(sql);
      console.log(`✅ Owner changed: ${fn}`);
    } catch (err) {
      console.error(`❌ Failed: ${fn} -`, err.message);
    }
  }

  await client.end();
  console.log('🏁 All done');
}

run();
