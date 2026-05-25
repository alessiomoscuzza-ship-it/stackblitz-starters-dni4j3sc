/*
  # Fix Admin Statistics Function Column Names

  Fixes the "structure of query does not match function result type" error by ensuring
  the SELECT statement column names exactly match the RETURN TABLE definition.

  ## Changes
  - Drop and recreate get_admin_statistics() function with correct column aliasing
*/

DROP FUNCTION IF EXISTS get_admin_statistics();

CREATE OR REPLACE FUNCTION get_admin_statistics()
RETURNS TABLE (
  user_id uuid,
  user_email text,
  user_name text,
  company_name text,
  total_quotes bigint,
  completed_quotes bigint,
  draft_quotes bigint,
  archived_quotes bigint,
  total_customers bigint,
  last_activity timestamptz
)
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() AND is_admin = true
  ) THEN
    RAISE EXCEPTION 'Access denied: admin privileges required';
  END IF;

  RETURN QUERY
  SELECT 
    p.id,
    au.email,
    p.full_name,
    p.company_name,
    COALESCE(COUNT(DISTINCT q.id), 0)::bigint,
    COALESCE(COUNT(DISTINCT q.id) FILTER (WHERE q.status = 'completed'), 0)::bigint,
    COALESCE(COUNT(DISTINCT q.id) FILTER (WHERE q.status = 'draft'), 0)::bigint,
    COALESCE(COUNT(DISTINCT q.id) FILTER (WHERE q.status = 'archived'), 0)::bigint,
    COALESCE(COUNT(DISTINCT c.id), 0)::bigint,
    MAX(q.updated_at)
  FROM profiles p
  JOIN auth.users au ON p.id = au.id
  LEFT JOIN quotes q ON q.user_id = p.id
  LEFT JOIN customers c ON c.user_id = p.id
  GROUP BY p.id, au.email, p.full_name, p.company_name
  ORDER BY last_activity DESC NULLS LAST;
END;
$$;

GRANT EXECUTE ON FUNCTION get_admin_statistics() TO authenticated;
