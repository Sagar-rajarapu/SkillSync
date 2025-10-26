# ATS Frontend

## Supabase Setup

To set up Supabase for the frontend, follow these steps:

1. Create a new file `env-local.js` in the frontend directory, copying the structure from `env-example.js`

2. Replace the example values with your actual Supabase credentials:

```js
// frontend/env-local.js
const SUPABASE_CONFIG = {
  url: 'https://your-project.supabase.co',           // Replace with your Supabase URL
  anonKey: 'your-anon-key-from-supabase-dashboard',  // Replace with your anon key
  apiUrl: 'http://localhost:8000/api'                // Backend API URL
};

export default SUPABASE_CONFIG;
```

You can find your Supabase URL and anon key in your Supabase dashboard under:
Project Settings > API > Project URL and Project API keys

3. Restart your development server after making these changes.

## Alternative: Using Environment Variables

If you prefer to use environment variables instead, create a `.env.local` file in the frontend directory:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-from-supabase-dashboard
NEXT_PUBLIC_API_URL=http://localhost:8000/api
```

## Running the Application

```bash
npm run dev
# or
yarn dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to see the application. 