-- FIX: Add missing columns required for session completion and sorting
DO $$ 
BEGIN 
    -- Add end_time if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='exercise_sessions' AND column_name='end_time') THEN
        ALTER TABLE public.exercise_sessions ADD COLUMN end_time TIMESTAMP WITH TIME ZONE;
    END IF;

    -- Add created_at if missing (for sorting)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='exercise_sessions' AND column_name='created_at') THEN
        ALTER TABLE public.exercise_sessions ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL;
    END IF;

    -- Relax constraints to allow session saving even if plan_id is missing
    ALTER TABLE public.exercise_sessions ALTER COLUMN plan_id DROP NOT NULL;
    ALTER TABLE public.session_progress ALTER COLUMN plan_id DROP NOT NULL;
END $$;

-- FORCE REFRESH: This tells Supabase to reload the schema definitions immediately
NOTIFY pgrst, 'reload schema';
