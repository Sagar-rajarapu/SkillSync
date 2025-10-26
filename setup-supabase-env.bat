@echo off
echo Setting up Supabase environment variables for ATS...

:: Create the .env.local file
echo # Supabase Configuration > frontend\.env.local
echo NEXT_PUBLIC_SUPABASE_URL=your_supabase_url >> frontend\.env.local
echo NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key >> frontend\.env.local
echo NEXT_PUBLIC_API_URL=http://localhost:8000/api >> frontend\.env.local

:: Create backend .env file
echo # Supabase Configuration > .env
echo SUPABASE_URL=your_supabase_url >> .env
echo SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key >> .env

echo Environment files created successfully!
echo.
echo Please update the placeholders with your actual Supabase credentials:
echo - frontend\.env.local
echo - .env
echo.
echo You can find these values in your Supabase dashboard under Project Settings > API.
pause 