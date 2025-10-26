-- Check table structure
SELECT table_name, EXISTS (
    SELECT 1
    FROM information_schema.tables 
    WHERE table_schema = 'public'
    AND table_name = table_name
) as exists
FROM (VALUES 
    ('profiles'),
    ('companies'),
    ('jobs'),
    ('candidates'),
    ('applications'),
    ('interviews'),
    ('notifications'),
    ('ai_matching')
) as tables(table_name);

-- Check if notifications table is properly set up
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'notifications';
