// Supabase Configuration for Frontend
// Copy this file to env-local.js and fill in your Supabase credentials

const config = {
  // Your Supabase project URL
  // Get from: https://app.supabase.com/project/_/settings/api
  url: 'https://xnhbvyemmuwrvejerkcv.supabase.co',
  
  // Your Supabase anonymous key (safe to expose in frontend)
  // Get from: https://app.supabase.com/project/_/settings/api
  anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhuaGJ2eWVtbXV3cnZlamVya2N2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA3OTI2NDUsImV4cCI6MjA3NjM2ODY0NX0.VA9oN9fbfUXVe3iAbYea_8rV_9Hqp2kwMKByIlm2Ry4',
  
  // Backend API URL
  apiUrl: 'http://localhost:8000',
};

module.exports = config;
export default config;
