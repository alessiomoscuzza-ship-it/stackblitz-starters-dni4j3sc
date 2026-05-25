/*
  # Fix Admin Statistics Column Names - Final Fix

  The column names in the final SELECT must match EXACTLY the names
  defined in the RETURNS TABLE clause.

  ## Changes
  - Ensure all column names in the final SELECT match the RETURNS TABLE definition
  - Use explicit AS clauses to map from CTE columns to expected names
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
    WHERE profiles.id = auth.uid() AND profiles.is_admin = true
  ) THEN
    RAISE EXCEPTION 'Access denied: admin privileges required';
  END IF;

  RETURN QUERY
  WITH user_stats AS (
    SELECT 
      p.id as uid,
      au.email as uemail,
      p.full_name as uname,
      p.company_name as ucompany,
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
    uid AS user_id,
    uemail AS user_email,
    uname AS user_name,
    ucompany AS company_name,
    total_q AS total_quotes,
    completed_q AS completed_quotes,
    draft_q AS draft_quotes,
    archived_q AS archived_quotes,
    total_c AS total_customers,
    last_act AS last_activity
  FROM user_stats
  ORDER BY last_act DESC NULLS LAST;
END;
$$;

GRANT EXECUTE ON FUNCTION get_admin_statistics() TO authenticated;
