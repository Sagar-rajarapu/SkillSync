# ATS Backend

## Supabase Setup

To set up Supabase for the backend, follow these steps:

1. Create a new file `app/core/env_local.py` (note the underscore) by copying the structure from `app/core/env-example.py`

2. Replace the example values with your actual Supabase credentials:

```python
# app/core/env_local.py
SUPABASE_CONFIG = {
    "url": "https://your-project.supabase.co",  # Replace with your Supabase URL
    "service_role_key": "your-service-role-key-from-supabase-dashboard",  # Use service role key for backend
}
```

You can find your Supabase URL and service role key in your Supabase dashboard under:
Project Settings > API > Project URL and Project API keys (service_role key)

NOTE: The service_role key has full access to your database without RLS restrictions. Keep it secure and never expose it to the client.

3. Restart your backend server after making these changes.

## Alternative: Using Environment Variables

If you prefer to use environment variables instead, set the following environment variables:

```
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-from-supabase-dashboard
```

## Running the Backend

```bash
uvicorn app.main:app --reload
# or use the provided start script
./start_backend.bat
```

The API will be available at http://localhost:8000/api/

## API Documentation

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc 