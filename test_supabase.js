const { createClient } = require('@supabase/supabase-js');

// Try to load config from env-local.js
let supabaseUrl, supabaseKey;

try {
  // First try to get config from frontend/env-local.js
  const frontendConfig = require('./frontend/env-local');
  supabaseUrl = frontendConfig.default.url;
  supabaseKey = frontendConfig.default.anonKey;
  console.log('Using frontend Supabase configuration');
} catch (e) {
  console.log('Frontend config not found, trying environment variables');
  // Fall back to environment variables
  supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
}

// Check if we have the required config
if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase configuration!');
  console.error('Please ensure you have set up your environment variables or created env-local.js file');
  process.exit(1);
}

console.log(`Testing Supabase connection to: ${supabaseUrl}`);

// Create Supabase client
const supabase = createClient(supabaseUrl, supabaseKey);

async function testSupabaseConnection() {
  try {
    // Test 1: Get the current session
    console.log('Test 1: Checking session...');
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    
    if (sessionError) {
      console.error('❌ Session test failed:', sessionError.message);
    } else {
      console.log('✅ Session test passed!');
      console.log('Session data:', sessionData);
    }
    
    // Test 2: Check if we can access public information
    console.log('\nTest 2: Checking Supabase table access...');
    
    // Try to query a public table - this might fail if there are no public tables
    // but should still connect to Supabase
    try {
      const { data: tableData, error: tableError } = await supabase
        .from('profiles')
        .select('*')
        .limit(1);
      
      if (tableError) {
        if (tableError.code === '42P01') {
          console.log('⚠️ Table "profiles" does not exist, but Supabase connection works!');
        } else {
          console.warn('⚠️ Table query test result:', tableError.message);
        }
      } else {
        console.log('✅ Table query test passed!');
        console.log('Table data:', tableData);
      }
    } catch (tableQueryError) {
      console.error('❌ Error querying table:', tableQueryError.message);
    }
    
    // Final connection status
    console.log('\n=== Supabase Connection Test Summary ===');
    console.log('URL:', supabaseUrl);
    console.log('Connected:', !sessionError);
    console.log('Status:', !sessionError ? '✅ WORKING' : '❌ FAILED');
    console.log('=======================================');
    
  } catch (error) {
    console.error('Unexpected error during Supabase connection test:', error);
  }
}

// Run the test and handle unhandled promise rejections
testSupabaseConnection().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
}); 