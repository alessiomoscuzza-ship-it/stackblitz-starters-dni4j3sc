/*
  # Create Core Database Tables

  1. New Tables
    - `profiles`
      - `id` (uuid, primary key, references auth.users)
      - `email` (text)
      - `full_name` (text)
      - `company_name` (text)
      - `phone` (text)
      - `user_type` (text: 'free', 'professional', 'admin')
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `customers`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references profiles)
      - `name` (text)
      - `email` (text)
      - `phone` (text)
      - `vat_number` (text)
      - `address` (text)
      - `city` (text)
      - `postal_code` (text)
      - `province` (text)
      - `notes` (text)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `quotes`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references profiles)
      - `customer_id` (uuid, references customers, nullable)
      - `title` (text)
      - `customer_name` (text)
      - `input_data` (jsonb)
      - `result_data` (jsonb)
      - `status` (text: 'draft', 'completed', 'archived')
      - `notes` (text)
      - `installation_details` (jsonb)
      - Quote metadata (quote_number, validity_days, etc.)
      - Financial data (subtotal, vat_amount, total_amount, etc.)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `shared_quotes`
      - `id` (uuid, primary key)
      - `quote_id` (uuid, references quotes)
      - `shared_by` (uuid, references profiles)
      - `shared_with` (uuid, references profiles)
      - `can_edit` (boolean)
      - `shared_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to manage their own data
    - Add policies for shared quotes access
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  full_name text,
  company_name text,
  phone text,
  user_type text DEFAULT 'free' CHECK (user_type IN ('free', 'professional', 'admin')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create customers table
CREATE TABLE IF NOT EXISTS customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  email text,
  phone text,
  vat_number text,
  address text,
  city text,
  postal_code text,
  province text,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create quotes table
CREATE TABLE IF NOT EXISTS quotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  customer_id uuid REFERENCES customers(id) ON DELETE SET NULL,
  title text NOT NULL,
  customer_name text NOT NULL,
  input_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  result_data jsonb,
  status text DEFAULT 'draft' CHECK (status IN ('draft', 'completed', 'archived')),
  notes text,
  installation_details jsonb DEFAULT '[]'::jsonb,
  
  -- Quote metadata
  quote_number text,
  quote_status text CHECK (quote_status IN ('draft', 'sent', 'accepted', 'expired')),
  validity_days integer,
  issue_date date,
  expiry_date date,
  
  -- Visual identity
  custom_logo_url text,
  show_company_logo boolean DEFAULT true,
  
  -- Site summary
  site_summary jsonb,
  show_site_summary boolean DEFAULT true,
  
  -- Financial data
  global_discount_type text CHECK (global_discount_type IN ('percentage', 'fixed')),
  global_discount_value numeric,
  profit_margin_percentage numeric,
  vat_rate numeric,
  subtotal numeric,
  vat_amount numeric,
  total_amount numeric,
  
  -- Terms and conditions
  terms_and_conditions jsonb,
  payment_terms text,
  delivery_terms text,
  warranties text,
  exclusions text,
  
  -- Versioning
  quote_version integer DEFAULT 1,
  parent_quote_id uuid REFERENCES quotes(id) ON DELETE SET NULL,
  
  -- Notes and attachments
  internal_notes text,
  customer_notes text,
  executive_summary text,
  attachments jsonb,
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create shared_quotes table
CREATE TABLE IF NOT EXISTS shared_quotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_id uuid REFERENCES quotes(id) ON DELETE CASCADE NOT NULL,
  shared_by uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  shared_with uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  can_edit boolean DEFAULT false,
  shared_at timestamptz DEFAULT now(),
  UNIQUE(quote_id, shared_with)
);

-- Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE shared_quotes ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Customers policies
CREATE POLICY "Users can view own customers"
  ON customers FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can create own customers"
  ON customers FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own customers"
  ON customers FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own customers"
  ON customers FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Quotes policies
CREATE POLICY "Users can view own quotes"
  ON quotes FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR id IN (
    SELECT quote_id FROM shared_quotes WHERE shared_with = auth.uid()
  ));

CREATE POLICY "Users can create own quotes"
  ON quotes FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own quotes or shared with edit"
  ON quotes FOR UPDATE
  TO authenticated
  USING (
    user_id = auth.uid() OR
    id IN (
      SELECT quote_id FROM shared_quotes 
      WHERE shared_with = auth.uid() AND can_edit = true
    )
  )
  WITH CHECK (
    user_id = auth.uid() OR
    id IN (
      SELECT quote_id FROM shared_quotes 
      WHERE shared_with = auth.uid() AND can_edit = true
    )
  );

CREATE POLICY "Users can delete own quotes"
  ON quotes FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Shared quotes policies
CREATE POLICY "Users can view shares they created or received"
  ON shared_quotes FOR SELECT
  TO authenticated
  USING (shared_by = auth.uid() OR shared_with = auth.uid());

CREATE POLICY "Users can create shares for own quotes"
  ON shared_quotes FOR INSERT
  TO authenticated
  WITH CHECK (
    shared_by = auth.uid() AND
    EXISTS (SELECT 1 FROM quotes WHERE id = quote_id AND user_id = auth.uid())
  );

CREATE POLICY "Users can delete shares they created"
  ON shared_quotes FOR DELETE
  TO authenticated
  USING (shared_by = auth.uid());

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_customers_user_id ON customers(user_id);
CREATE INDEX IF NOT EXISTS idx_quotes_user_id ON quotes(user_id);
CREATE INDEX IF NOT EXISTS idx_quotes_customer_id ON quotes(customer_id);
CREATE INDEX IF NOT EXISTS idx_shared_quotes_quote_id ON shared_quotes(quote_id);
CREATE INDEX IF NOT EXISTS idx_shared_quotes_shared_with ON shared_quotes(shared_with);

-- Create function to auto-create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for new user signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_customers_updated_at
  BEFORE UPDATE ON customers
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_quotes_updated_at
  BEFORE UPDATE ON quotes
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();