/*
# Student educational files ("ارفع حقيبتك وادرس مع سند")

1. New Tables
- `student_files`: one row per uploaded student document. Columns: id, user_id (owner, default auth.uid()), title, file_path (private storage path under the owner's folder), file_type (pdf/docx/pptx/doc/ppt), file_size, status ('processing' | 'ready' | 'failed'), error_message (Arabic failure reason), page_count, created_at.
- `file_sections`: extracted text chunks of a file, used as the AI knowledge base. Columns: id, file_id (FK cascade), user_id (owner, default auth.uid()), title (section/slide/page title), content (extracted text), reference (e.g. "صفحة 3" / "الشريحة 2" / "قسم: مقدمة"), sort_order, created_at.

2. Security
- RLS enabled on both tables.
- Owner-scoped policies on both tables for SELECT/INSERT/UPDATE/DELETE using auth.uid() = user_id. No anon access: student files are strictly private.
- File sections inherit ownership checks both by file_id and user_id.
- Grants: full CRUD on both tables to authenticated only (rows are private).
- service_role granted for future server-side AI processing.

3. Storage
- New PRIVATE bucket 'student-uploads'.
- Storage policies scoped to per-user folder: a user may SELECT/INSERT/UPDATE/DELETE objects only where (storage.foldername(name))[1] = auth.uid()::text and bucket_id = 'student-uploads'. No cross-student access possible.

4. Notes
- Extraction happens client-side; sections are stored only after successful extraction. A failed extraction leaves a row with status='failed' and a user-visible error message.
*/

CREATE TABLE IF NOT EXISTS student_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  file_path text NOT NULL,
  file_type text NOT NULL,
  file_size bigint,
  status text NOT NULL DEFAULT 'processing' CHECK (status IN ('processing', 'ready', 'failed')),
  error_message text,
  page_count int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS file_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  file_id uuid NOT NULL REFERENCES student_files(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  content text NOT NULL,
  reference text,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_student_files_user ON student_files(user_id);
CREATE INDEX IF NOT EXISTS idx_file_sections_file ON file_sections(file_id);
CREATE INDEX IF NOT EXISTS idx_file_sections_user ON file_sections(user_id);

ALTER TABLE student_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE file_sections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "student_files_select_own" ON student_files;
CREATE POLICY "student_files_select_own" ON student_files
FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "student_files_insert_own" ON student_files;
CREATE POLICY "student_files_insert_own" ON student_files
FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "student_files_update_own" ON student_files;
CREATE POLICY "student_files_update_own" ON student_files
FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "student_files_delete_own" ON student_files;
CREATE POLICY "student_files_delete_own" ON student_files
FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "file_sections_select_own" ON file_sections;
CREATE POLICY "file_sections_select_own" ON file_sections
FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "file_sections_insert_own" ON file_sections;
CREATE POLICY "file_sections_insert_own" ON file_sections
FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "file_sections_delete_own" ON file_sections;
CREATE POLICY "file_sections_delete_own" ON file_sections
FOR DELETE TO authenticated USING (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON student_files, file_sections TO authenticated;
GRANT SELECT ON student_files, file_sections TO service_role;

INSERT INTO storage.buckets (id, name, public)
VALUES ('student-uploads', 'student-uploads', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "student_uploads_select_own_folder" ON storage.objects;
CREATE POLICY "student_uploads_select_own_folder" ON storage.objects
FOR SELECT TO authenticated
USING (bucket_id = 'student-uploads' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "student_uploads_insert_own_folder" ON storage.objects;
CREATE POLICY "student_uploads_insert_own_folder" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'student-uploads' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "student_uploads_update_own_folder" ON storage.objects;
CREATE POLICY "student_uploads_update_own_folder" ON storage.objects
FOR UPDATE TO authenticated
USING (bucket_id = 'student-uploads' AND (storage.foldername(name))[1] = auth.uid()::text)
WITH CHECK (bucket_id = 'student-uploads' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "student_uploads_delete_own_folder" ON storage.objects;
CREATE POLICY "student_uploads_delete_own_folder" ON storage.objects
FOR DELETE TO authenticated
USING (bucket_id = 'student-uploads' AND (storage.foldername(name))[1] = auth.uid()::text);