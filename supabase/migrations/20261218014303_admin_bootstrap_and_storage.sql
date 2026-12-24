/*
# Admin bootstrap function + private storage bucket for course PDFs

1. Functions
- promote_to_admin(p_email, p_invite_code): SECURITY DEFINER. Promotes an existing signed-up user to role='admin' ONLY when the invite code matches the configured constant. The code is set by editing this function; default seed value SANAD-ADMIN-2026. Actor is derived from auth.uid(), email parameter only selects the target (must be own email or an admin calling it for others... restricted to own account only for safety).
- Execution revoked from anon; granted to authenticated. Service role keeps implicit bypass.

2. Storage
- New private bucket 'course-materials' for uploaded PDF course files.
- Storage policies: admin can upload/delete; any authenticated user can read (students need course PDFs) — files served via short-lived signed URLs.

3. Security notes
- Role escalation requires knowledge of the invite code; the browser never obtains admin rights otherwise.
- Bucket is private: no permanent public URLs.
*/

CREATE OR REPLACE FUNCTION promote_to_admin(p_email text, p_invite_code text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
BEGIN
  IF p_invite_code IS DISTINCT FROM 'SANAD-ADMIN-2026' THEN
    RAISE EXCEPTION 'Invalid invite code';
  END IF;

  SELECT id INTO v_user_id FROM auth.users WHERE lower(email) = lower(p_email);
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'User not found';
  END IF;
  IF v_user_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Can only promote own account';
  END IF;

  UPDATE profiles SET role = 'admin' WHERE id = v_user_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION promote_to_admin(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION promote_to_admin(text, text) TO authenticated;

INSERT INTO storage.buckets (id, name, public)
VALUES ('course-materials', 'course-materials', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "materials_admin_upload" ON storage.objects;
CREATE POLICY "materials_admin_upload" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'course-materials' AND is_admin());

DROP POLICY IF EXISTS "materials_admin_delete" ON storage.objects;
CREATE POLICY "materials_admin_delete" ON storage.objects
FOR DELETE TO authenticated
USING (bucket_id = 'course-materials' AND is_admin());

DROP POLICY IF EXISTS "materials_auth_read" ON storage.objects;
CREATE POLICY "materials_auth_read" ON storage.objects
FOR SELECT TO authenticated
USING (bucket_id = 'course-materials');

DROP POLICY IF EXISTS "materials_admin_update" ON storage.objects;
CREATE POLICY "materials_admin_update" ON storage.objects
FOR UPDATE TO authenticated
USING (bucket_id = 'course-materials' AND is_admin())
WITH CHECK (bucket_id = 'course-materials' AND is_admin());