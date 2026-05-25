/*
  # Create Admin Statistics Function

  ## Purpose
  Creates a PostgreSQL function that returns comprehensive statistics for admin users,
  including per-user metrics and activity data.

  ## Changes
  1. Create function `get_admin_statistics()` that returns:
     - User identification (ID, email, name, company)
     - Quote counts by status (total, completed, draft, archived)
     - Customer counts
     - Last activity timestamp
  
  ## Security
  - Function is SECURITY DEFINER to bypass RLS for admin queries
  - Only accessible to authenticated users with is_admin = true
  - Returns aggregated data without exposing sensitive details

  ## Returns
  Table with columns:
  - user_id: UUID of the user
  - user_email: User's email address
  - user_name: User's full name
  - company_name: Company name
  - total_quotes: Total number of quotes
  - completed_quotes: Number of completed quotes
  - draft_quotes: Number of draft quotes
  - archived_quotes: Number of archived quotes
  - total_customers: Total number of customers
  - last_activity: Timestamp of last quote update
*/

-- Drop function if exists
DROP FUNCTION IF EXISTS get_admin_statistics();

-- Create the admin statistics function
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
  -- Check if the requesting user is an admin
  IF NOT EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() AND is_admin = true
  ) THEN
    RAISE EXCEPTION 'Access denied: admin privileges required';
  END IF;

  -- Return statistics for all users
  RETURN QUERY
  SELECT 
    p.id as user_id,
    au.email as user_email,
    p.full_name as user_name,
    p.company_name,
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
  ORDER BY last_activity DESC NULLS LAST;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION get_admin_statistics() TO authenticated;

-- Add comment
COMMENT ON FUNCTION get_admin_statistics() IS 'Returns comprehensive statistics for admin users. Only accessible to users with is_admin = true.';
