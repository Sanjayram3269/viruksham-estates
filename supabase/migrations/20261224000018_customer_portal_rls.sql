-- =============================================================================
-- Migration 018: Customer Portal RLS Policies (FINAL — PROFILE_ID MODEL with UNIQUE)
-- Viruksham Estates — Phase 5 Customer Portal
-- Depends on: 002_profiles_and_auth.sql, 005_crm.sql, 007_rls.sql
-- =============================================================================

-- =====================================================================
-- OWNERSHIP MODEL — EXPLICIT RELATIONSHIP DESIGN WITH UNIQUE PROFILE_ID
-- =====================================================================
-- PROBLEM: customers table has id (random UUID) and created_by (admin audit).
-- There is NO explicit link between customer records and auth accounts.
-- created_by is an AUDIT field, NOT ownership proof.
--
-- SOLUTION: Add profile_id column to customers table with UNIQUE constraint.
-- This creates an EXPLICIT, reliable customer-account ownership relationship.
-- ONE profile_id can only link to ONE customer record (where profile_id IS NOT NULL).
-- Multiple customers can have profile_id = NULL (admin-created, unlinked).
--
-- Ownership chain:
--   auth.uid() → profiles.id → customers.profile_id → customers.id → related records
--
-- RLS uses profile_id = auth.uid() EXCLUSIVELY. Never created_by.
-- =====================================================================

-- -----------------------------------------------------------------------------
-- 1. Add profile_id column for explicit customer-account ownership
-- -----------------------------------------------------------------------------

-- Add profile_id column with FK to profiles; UNIQUE index ensures one customer per profile
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

-- UNIQUE constraint: one customer record per profile_id (NULLs allowed — multiple unlinked admins OK)
CREATE UNIQUE INDEX IF NOT EXISTS idx_customers_profile_id ON public.customers(profile_id);

-- Backfill: self-registered customers have created_by = id
-- Set profile_id = id for these records (explicit ownership link)
UPDATE public.customers
SET profile_id = id
WHERE profile_id IS NULL
  AND created_by = id;

-- -----------------------------------------------------------------------------
-- 2. Add 'customer' to profiles.role CHECK constraint
-- -----------------------------------------------------------------------------

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('admin', 'superadmin', 'customer'));

-- -----------------------------------------------------------------------------
-- 3. Update trigger to allow 'customer' role
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.prevent_role_self_elevation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
SET row_security = off
AS $$
DECLARE
  _caller_uid UUID;
  _caller_role TEXT;
  _current_db_user TEXT;
  _auth_role TEXT;
BEGIN
  _caller_uid := auth.uid();
  _current_db_user := current_user;
  _auth_role := coalesce(
    pg_catalog.current_setting('request.jwt.claim.role', true),
    auth.role()
  );

  -- BOOTSTRAP / SYSTEM EXECUTION PATH
  IF _auth_role = 'service_role' OR (
    _current_db_user IN ('postgres', 'supabase_admin') AND
    _caller_uid IS NULL AND
    pg_catalog.current_setting('request.jwt.claim.role', true) IS NULL
  ) THEN
    RETURN NEW;
  END IF;

  -- VALID ROLE VALUES: now includes 'customer'
  IF NEW.role IS NULL OR NEW.role NOT IN ('admin', 'superadmin', 'customer') THEN
    RAISE EXCEPTION 'Role assignment denied: invalid role value.';
  END IF;

  -- ON INSERT: Only existing superadmins can create admin/superadmin profiles
  IF TG_OP = 'INSERT' THEN
    -- Superadmin role creation requires existing superadmin
    IF NEW.role = 'superadmin' THEN
      IF _caller_uid IS NULL THEN
        RAISE EXCEPTION 'Role assignment denied: missing caller identity.';
      END IF;

      SELECT role INTO _caller_role
      FROM public.profiles
      WHERE id = _caller_uid;

      IF _caller_role IS NULL OR _caller_role <> 'superadmin' THEN
        RAISE EXCEPTION 'Role assignment denied: only superadmins may create superadmin profiles.';
      END IF;
    END IF;

    -- Admin role creation requires existing admin/superadmin
    IF NEW.role = 'admin' THEN
      IF _caller_uid IS NULL THEN
        RAISE EXCEPTION 'Role assignment denied: missing caller identity.';
      END IF;

      SELECT role INTO _caller_role
      FROM public.profiles
      WHERE id = _caller_uid;

      IF _caller_role IS NULL OR _caller_role NOT IN ('admin', 'superadmin') THEN
        RAISE EXCEPTION 'Role assignment denied: only admins may create admin profiles.';
      END IF;
    END IF;

    -- Customer role creation: users can only create their own customer profile
    IF NEW.role = 'customer' THEN
      IF _caller_uid IS NULL THEN
        RAISE EXCEPTION 'Role assignment denied: missing caller identity.';
      END IF;

      -- Customer can only create profile with their own auth.uid
      IF NEW.id <> _caller_uid THEN
        RAISE EXCEPTION 'Role assignment denied: cannot create customer profile for another user.';
      END IF;
    END IF;

    RETURN NEW;
  END IF;

  -- ON UPDATE: Protect role column modifications
  IF OLD.role IS DISTINCT FROM NEW.role THEN
    IF _caller_uid IS NULL THEN
      RAISE EXCEPTION 'Role modification denied: missing caller identity.';
    END IF;

    SELECT role INTO _caller_role
    FROM public.profiles
    WHERE id = _caller_uid;

    IF _caller_role IS NULL THEN
      RAISE EXCEPTION 'Role modification denied: caller profile does not exist.';
    END IF;

    -- Only superadmins can modify roles
    IF _caller_role <> 'superadmin' THEN
      RAISE EXCEPTION 'Role modification denied: only superadmins may modify profile roles.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- 3a. Customer field-update restriction trigger
--     Prevents non-admin customers from modifying admin-only fields
--     (notes, created_by, profile_id, source_enquiry_id, id).
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.prevent_customer_admin_field_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
SET row_security = off
AS $$
BEGIN
  -- Admins can modify any field
  IF public.is_admin() THEN
    RETURN NEW;
  END IF;

  -- Non-admins cannot modify admin-only fields
  IF NEW.id IS DISTINCT FROM OLD.id THEN
    RAISE EXCEPTION 'Customers cannot modify the id field.';
  END IF;
  IF NEW.notes IS DISTINCT FROM OLD.notes THEN
    RAISE EXCEPTION 'Customers cannot modify the notes field.';
  END IF;
  IF NEW.created_by IS DISTINCT FROM OLD.created_by THEN
    RAISE EXCEPTION 'Customers cannot modify the created_by field.';
  END IF;
  IF NEW.profile_id IS DISTINCT FROM OLD.profile_id THEN
    RAISE EXCEPTION 'Customers cannot modify the profile_id field.';
  END IF;
  IF NEW.source_enquiry_id IS DISTINCT FROM OLD.source_enquiry_id THEN
    RAISE EXCEPTION 'Customers cannot modify the source_enquiry_id field.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_customer_admin_field_update ON public.customers;
CREATE TRIGGER trg_prevent_customer_admin_field_update
  BEFORE UPDATE ON public.customers
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_customer_admin_field_update();

-- -----------------------------------------------------------------------------
-- 4. CORRECTED customer-level RLS policies for profiles table
-- -----------------------------------------------------------------------------

-- Customers can read their own profile
DROP POLICY IF EXISTS "Customers can select own profile" ON public.profiles;
CREATE POLICY "Customers can select own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (id = auth.uid());

-- Customers can update their own profile (non-role fields only - enforced by trigger)
DROP POLICY IF EXISTS "Customers can update own profile" ON public.profiles;
CREATE POLICY "Customers can update own profile"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- -----------------------------------------------------------------------------
-- 5. CORRECTED customer-level RLS policies for customers table
-- OWNERSHIP: profile_id = auth.uid() (explicit relationship)
-- NEVER: created_by = auth.uid() (audit field, not ownership)
-- UNIQUE index idx_customers_profile_id ensures one customer per profile
-- -----------------------------------------------------------------------------

-- Customers can read their own customer record
DROP POLICY IF EXISTS "Customers can select own customer record" ON public.customers;
CREATE POLICY "Customers can select own customer record"
  ON public.customers
  FOR SELECT
  TO authenticated
  USING (profile_id = auth.uid());

-- Customers can update their own customer record (permitted fields only)
-- NOTE: Column-level restrictions enforced by trigger (prevent_customer_admin_field_update).
-- RLS provides row-level protection only. WITH CHECK ensures profile_id stays = auth.uid().
DROP POLICY IF EXISTS "Customers can update own customer record" ON public.customers;
CREATE POLICY "Customers can update own customer record"
  ON public.customers
  FOR UPDATE
  TO authenticated
  USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());