// Quick frontend test - add this to browser console (F12)
// This will test if your frontend can connect to Supabase

// Test 1: Check if supabase client exists
console.log('Supabase client:', window.supabase || 'Not found');

// Test 2: Try a simple query
fetch('https://mjopdcgjmjmvnabsoedf.supabase.co/rest/v1/products?select=id,name&limit=1', {
  headers: {
    'apikey': 'your-anon-key-here',
    'Authorization': 'Bearer your-anon-key-here'
  }
})
.then(r => r.json())
.then(data => console.log('Direct API test:', data))
.catch(err => console.error('API error:', err));

// Test 3: Check for JavaScript errors
console.log('Check for errors above this line');