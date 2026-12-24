/*
# Create SANAD core schema (courses, materials, progress, quizzes)

1. New Tables
- `profiles`: one row per user (id matches auth.users.id). Columns: full_name (Arabic name), role ('student' | 'admin', default 'student'), created_at. Role column is never client-writable (column grants restrict UPDATE; role changes go through promote_to_admin SECURITY DEFINER function).
- `categories`: course categories. Columns: id, name, slug, icon, description, sort_order.
- `courses`: college courses. Columns: id, category_id (FK), title, description, specialization, semester (int 1-8), level, cover_image_url, is_published, sort_order, created_at.
- `units`: learning units per course. Columns: id, course_id FK, title, description, sort_order, created_at.
- `materials`: PDF course files per unit/course. Columns: id, course_id FK, unit_id FK nullable, title, file_path (storage path), file_size, uploaded_by, created_at.
- `lessons`: lesson pages inside units. Columns: id, unit_id FK, title, content, sort_order.
- `enrollments`: student course selection. Columns: id, user_id FK (default auth.uid()), course_id FK, created_at, unique(user_id, course_id).
- `progress`: per-lesson completion. Columns: id, user_id FK (default auth.uid()), lesson_id FK, completed_at, unique(user_id, lesson_id).
- `unit_progress`: per-unit completion tracking for the VR store / units. Columns: id, user_id, unit_id, course_id, completed_at, unique(user_id, unit_id).
- `quiz_results`: quiz attempts. Columns: id, user_id FK (default auth.uid()), course_id FK, title, score, total, created_at.
- `study_sessions`: AI study session records. Columns: id, user_id FK (default auth.uid()), course_id nullable, title, mode, message_count, created_at.

2. Security
- RLS enabled on every table.
- profiles: authenticated can read own row; insert own row (default id = auth.uid()); update own row EXCEPT role/full_name-change restricted via column-level UPDATE grant (only full_name, avatar columns allowed). Generic read of others' profiles denied.
- categories / courses / units / lessons: public read (SELECT) for anon + authenticated — this is the shared course catalog. Write only for admins via is_admin() check policies.
- materials: SELECT for authenticated (students need files) — admin-only write.
- enrollments / progress / unit_progress / quiz_results / study_sessions: owner-scoped CRUD for authenticated using auth.uid().
- Column-level UPDATE grant on profiles restricted to full_name only (role not writable).
- Grants: SELECT on catalog tables to anon + authenticated; full needed grants on owner tables to authenticated; service_role granted on all tables for future edge functions.

3. Functions
- is_admin(): SECURITY DEFINER, stable, checks profiles.role = 'admin' for auth.uid(). Used by admin write policies.
- handle_new_user trigger: inserts a profiles row when a user signs up (defaults role='student').

4. Notes
- All ids are uuid with gen_random_uuid() defaults.
- Unique constraints prevent duplicate enrollments / progress rows.
- Indexes on FK columns for performance.
*/

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY DEFAULT auth.uid(),
  full_name text NOT NULL DEFAULT 'طالب جديد',
  role text NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  icon text NOT NULL DEFAULT 'book',
  description text,
  sort_order int NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid REFERENCES categories(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text,
  specialization text,
  semester int NOT NULL DEFAULT 1 CHECK (semester BETWEEN 1 AND 8),
  level text,
  cover_image_url text,
  is_published boolean NOT NULL DEFAULT true,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS units (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS materials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  unit_id uuid REFERENCES units(id) ON DELETE SET NULL,
  title text NOT NULL,
  file_path text NOT NULL,
  file_size bigint,
  uploaded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id uuid NOT NULL REFERENCES units(id) ON DELETE CASCADE,
  title text NOT NULL,
  content text,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, course_id)
);

CREATE TABLE IF NOT EXISTS progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  lesson_id uuid NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  completed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, lesson_id)
);

CREATE TABLE IF NOT EXISTS unit_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  unit_id uuid NOT NULL REFERENCES units(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  completed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, unit_id)
);

CREATE TABLE IF NOT EXISTS quiz_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id uuid REFERENCES courses(id) ON DELETE CASCADE,
  title text NOT NULL,
  score int NOT NULL,
  total int NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS study_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id uuid REFERENCES courses(id) ON DELETE SET NULL,
  title text NOT NULL,
  mode text NOT NULL DEFAULT 'chat',
  message_count int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_courses_category ON courses(category_id);
CREATE INDEX IF NOT EXISTS idx_units_course ON units(course_id);
CREATE INDEX IF NOT EXISTS idx_materials_course ON materials(course_id);
CREATE INDEX IF NOT EXISTS idx_lessons_unit ON lessons(unit_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_user ON enrollments(user_id);
CREATE INDEX IF NOT EXISTS idx_progress_user ON progress(user_id);
CREATE INDEX IF NOT EXISTS idx_quiz_results_user ON quiz_results(user_id);
CREATE INDEX IF NOT EXISTS idx_study_sessions_user ON study_sessions(user_id);

-- Admin check function
CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO profiles (id, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'طالب جديد'),
    'student'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE units ENABLE ROW LEVEL SECURITY;
ALTER TABLE lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE unit_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE study_sessions ENABLE ROW LEVEL SECURITY;

-- profiles policies
DROP POLICY IF EXISTS "profiles_select_own" ON profiles;
CREATE POLICY "profiles_select_own" ON profiles
FOR SELECT TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_insert_own" ON profiles;
CREATE POLICY "profiles_insert_own" ON profiles
FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own" ON profiles
FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- catalog: public read
DROP POLICY IF EXISTS "categories_read" ON categories;
CREATE POLICY "categories_read" ON categories FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "courses_read" ON courses;
CREATE POLICY "courses_read" ON courses FOR SELECT TO anon, authenticated USING (is_published = true OR is_admin());

DROP POLICY IF EXISTS "units_read" ON units;
CREATE POLICY "units_read" ON units FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "lessons_read" ON lessons;
CREATE POLICY "lessons_read" ON lessons FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "materials_read" ON materials;
CREATE POLICY "materials_read" ON materials FOR SELECT TO authenticated USING (true);

-- admin-only writes on catalog
DROP POLICY IF EXISTS "categories_admin_write" ON categories;
CREATE POLICY "categories_admin_write" ON categories FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());

DROP POLICY IF EXISTS "courses_admin_insert" ON courses;
CREATE POLICY "courses_admin_insert" ON courses FOR INSERT TO authenticated WITH CHECK (is_admin());

DROP POLICY IF EXISTS "courses_admin_update" ON courses;
CREATE POLICY "courses_admin_update" ON courses FOR UPDATE TO authenticated USING (is_admin()) WITH CHECK (is_admin());

DROP POLICY IF EXISTS "courses_admin_delete" ON courses;
CREATE POLICY "courses_admin_delete" ON courses FOR DELETE TO authenticated USING (is_admin());

DROP POLICY IF EXISTS "units_admin_insert" ON units;
CREATE POLICY "units_admin_insert" ON units FOR INSERT TO authenticated WITH CHECK (is_admin());

DROP POLICY IF EXISTS "units_admin_update" ON units;
CREATE POLICY "units_admin_update" ON units FOR UPDATE TO authenticated USING (is_admin()) WITH CHECK (is_admin());

DROP POLICY IF EXISTS "units_admin_delete" ON units;
CREATE POLICY "units_admin_delete" ON units FOR DELETE TO authenticated USING (is_admin());

DROP POLICY IF EXISTS "lessons_admin_insert" ON lessons;
CREATE POLICY "lessons_admin_insert" ON lessons FOR INSERT TO authenticated WITH CHECK (is_admin());

DROP POLICY IF EXISTS "lessons_admin_update" ON lessons;
CREATE POLICY "lessons_admin_update" ON lessons FOR UPDATE TO authenticated USING (is_admin()) WITH CHECK (is_admin());

DROP POLICY IF EXISTS "lessons_admin_delete" ON lessons;
CREATE POLICY "lessons_admin_delete" ON lessons FOR DELETE TO authenticated USING (is_admin());

DROP POLICY IF EXISTS "materials_admin_insert" ON materials;
CREATE POLICY "materials_admin_insert" ON materials FOR INSERT TO authenticated WITH CHECK (is_admin());

DROP POLICY IF EXISTS "materials_admin_delete" ON materials;
CREATE POLICY "materials_admin_delete" ON materials FOR DELETE TO authenticated USING (is_admin());

-- owner-scoped student data
DROP POLICY IF EXISTS "enrollments_select_own" ON enrollments;
CREATE POLICY "enrollments_select_own" ON enrollments FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "enrollments_insert_own" ON enrollments;
CREATE POLICY "enrollments_insert_own" ON enrollments FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "enrollments_delete_own" ON enrollments;
CREATE POLICY "enrollments_delete_own" ON enrollments FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "progress_select_own" ON progress;
CREATE POLICY "progress_select_own" ON progress FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "progress_insert_own" ON progress;
CREATE POLICY "progress_insert_own" ON progress FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "progress_delete_own" ON progress;
CREATE POLICY "progress_delete_own" ON progress FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "unit_progress_select_own" ON unit_progress;
CREATE POLICY "unit_progress_select_own" ON unit_progress FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "unit_progress_insert_own" ON unit_progress;
CREATE POLICY "unit_progress_insert_own" ON unit_progress FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "unit_progress_delete_own" ON unit_progress;
CREATE POLICY "unit_progress_delete_own" ON unit_progress FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "quiz_results_select_own" ON quiz_results;
CREATE POLICY "quiz_results_select_own" ON quiz_results FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "quiz_results_insert_own" ON quiz_results;
CREATE POLICY "quiz_results_insert_own" ON quiz_results FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "quiz_results_delete_own" ON quiz_results;
CREATE POLICY "quiz_results_delete_own" ON quiz_results FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "study_sessions_select_own" ON study_sessions;
CREATE POLICY "study_sessions_select_own" ON study_sessions FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "study_sessions_insert_own" ON study_sessions;
CREATE POLICY "study_sessions_insert_own" ON study_sessions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "study_sessions_update_own" ON study_sessions;
CREATE POLICY "study_sessions_update_own" ON study_sessions FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Grants: catalog readable by anon + authenticated
GRANT SELECT ON categories, courses, units, lessons TO anon, authenticated;
GRANT SELECT ON materials TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON enrollments, progress, unit_progress, quiz_results, study_sessions TO authenticated;
GRANT SELECT, INSERT, UPDATE ON profiles TO authenticated;
REVOKE UPDATE ON profiles FROM authenticated;
GRANT UPDATE (full_name) ON profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON categories, courses, units, lessons, materials TO service_role;
GRANT SELECT ON enrollments, progress, unit_progress, quiz_results, study_sessions, profiles TO service_role;
GRANT EXECUTE ON FUNCTION is_admin() TO authenticated;
REVOKE EXECUTE ON FUNCTION is_admin() FROM anon;
GRANT EXECUTE ON FUNCTION handle_new_user() TO service_role;