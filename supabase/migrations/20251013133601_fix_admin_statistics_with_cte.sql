/*
  # Fix Admin Statistics with CTE

  Uses a Common Table Expression (CTE) to ensure column names match exactly
  what the RETURN TABLE expects, avoiding the "structure does not match" error.

  ## Changes
  - Rewrite function using CTE to have explicit column names
  - This ensures the query structure matches the return type exactly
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
  WITH user_stats AS (
    SELECT 
      p.id,
      au.email,
      p.full_name,
      p.company_name,
      COALESCE(COUNT(DISTINCT q.id), 0)::bigint as total_q,
      COALESCE(COUNT(DISTINCT q.id) FILTER (WHERE q.status = 'completed'), 0)::bigint as completed_q,
      COALESCE(COUNT(DISTINCT q.id) FILTER (WHERE q.status = 'draft'), 0)::bigint as draft_q,
      COALESCE(COUNT(DISTINCT q.id) FILTER (WHERE q.status = 'archived'), 0)::bigint as archived_q,
      COALESCE(COUNT(DISTINCT c.id), 0)::bigint as total_c,
      MAX(q.updated_at) as last_act
    FROM profiles p
    JOIN auth.users au ON p.id = au.id
    LEFT JOIN quotes q ON q.user_id = p.id
    LEFT JOIN customers c ON c.user_id = p.id
    GROUP BY p.id, au.email, p.full_name, p.company_name
  )
  SELECT 
    id,
    email,
    full_name,
    company_name,
    total_q,
    completed_q,
    draft_q,
    archived_q,
    total_c,
    last_act
  FROM user_stats
  ORDER BY last_act DESC NULLS LAST;
END;
$$;

GRANT EXECUTE ON FUNCTION get_admin_statistics() TO authenticated;
