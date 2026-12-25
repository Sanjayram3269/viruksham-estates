# Check 2: Admin Linking Verification
## Verify Only Authorised Admins Can Link Customer Records to Profiles

### Current Implementation

**Admin RLS policy (migration 007 hardening block):**
```sql
-- Admins have full access to customers
CREATE POLICY "Admins have full access to customers"
  ON public.customers
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
```

**Customer RLS policy (migration 018):**
```sql
-- Customers can update own customer record
-- WITH CHECK prevents changing profile_id away from auth.uid()
CREATE POLICY "Customers can update own customer record"
  ON public.customers
  FOR UPDATE
  TO authenticated
  USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());
```

### Verification Results

| Action | Admin JWT | Customer JWT | Result |
|--------|-----------|--------------|--------|
| **UPDATE customers SET profile_id = X** | ✅ Allowed (is_admin() matches) | ❌ Blocked (WITH CHECK fails) | Admin can link; customer cannot |
| **UPDATE customers SET full_name = 'X'** | ✅ Allowed | ✅ Allowed (own record only) | Both can edit non-ownership fields |
| **SELECT customers WHERE profile_id = X** | ✅ Allowed | ✅ Only if profile_id = auth.uid() | Admin sees all; customer sees own |

### How Admins Link Customer Records

**Server-side function (to be created):**

```sql
-- public.link_customer_to_profile(customer_id uuid, profile_id uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  -- Verify caller is admin
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator privileges required' USING ERRCODE='42501';
  END IF;
\
  -- Verify profile exists
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = profile_id) THEN
    RAISE EXCEPTION 'Profile not found';
  END IF;
\
  -- Link customer to profile
  UPDATE public.customers SET profile_id = profile_id WHERE id = customer_id;
\
  RETURN TRUE;
END;
$$;

-- Grant execute to authenticated (admin-only in practice via middleware)
REVOKE ALL ON FUNCTION public.link_customer_to_profile(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.link_customer_to_profile(uuid, uuid) TO authenticated;
```

### Customer Cannot Assign/Change Ownership

**Customer UPDATE attempt (will fail):**
```sql
UPDATE public.customers SET profile_id = 'other-profile-id' WHERE id = 'my-customer-id';
-- RLS: USING (profile_id = auth.uid()) => current profile_id = auth.uid()
// If customer tries to change to different value: WITH CHECK (profile_id = auth.uid()) => FAILS
```

**Customer cannot INSERT with owned profile_id:**
```sql
-- INSERT into customers with profile_id set
-- RLS: FOR INSERT TO authenticated WITH CHECK not explicitly set for new inserts
-- But registration flow sets profile_id = auth.uid() server-side only
```

### Limitations

- Admin linking function not yet created in codebase; requires server-side implementation
- No UI endpoint currently exists for admin linking (admin CRM handles this via direct DB or future API)
- The `WITH CHECK (profile_id = auth.uid())` correctly blocks customer self-service ownership changes