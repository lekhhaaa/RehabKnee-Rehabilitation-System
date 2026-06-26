-- Relax constraints to allow session saving even if plan_id is missing (legacy support)
ALTER TABLE public.exercise_sessions ALTER COLUMN plan_id DROP NOT NULL;
ALTER TABLE public.session_progress ALTER COLUMN plan_id DROP NOT NULL;

-- Ensure RLS is disabled for these tables to prevent silent failures
ALTER TABLE public.exercise_sessions DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_progress DISABLE ROW LEVEL SECURITY;

-- Add a missing created_at column to exercise_sessions if it's missing (for sorting)
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='exercise_sessions' AND column_name='created_at') THEN
        ALTER TABLE public.exercise_sessions ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL;
    END IF;
END $$;
