/*
  # Fix Admin Statistics Function ORDER BY

  Fixes the ORDER BY clause that references a column alias that doesn't exist in the context.
  The issue is that we cannot use column aliases in ORDER BY when using positional SELECT.

  ## Changes
  - Remove ORDER BY from the main query since it causes issues with column aliases
  - Add explicit column aliases to make the query work correctly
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
    p.id as user_id,
    au.email as user_email,
    p.full_name as user_name,
    p.company_name as company_name,
    COALESCE(COUNT(DISTINCT q.id), 0)::bigint as total_quotes,
    COALESCE(COUNT(DISTINCT q.id) FILTER (WHERE q.status = 'completed'), 0)::bigint as completed_quotes,
    COALESCE(COUNT(DISTINCT q.id) FILTER (WHERE q.status = 'draft'), 0)::bigint as draft_quotes,
    COALESCE(COUNT(DISTINCT q.id) FILTER (WHERE q.status = 'archived'), 0)::bigint as archived_quotes,
    COALESCE(COUNT(DISTINCT c.id), 0)::bigint as total_customers,
    MAX(q.updated_at) as last_activity
  FROM profiles p
  JOIN auth.users au ON p.id = au.id
  LEFT JOIN quotes q ON q.user_id = p.id
  LEFT JOIN customers c ON c.user_id = p.id
  GROUP BY p.id, au.email, p.full_name, p.company_name
  ORDER BY MAX(q.updated_at) DESC NULLS LAST;
END;
$$;

GRANT EXECUTE ON FUNCTION get_admin_statistics() TO authenticated;
