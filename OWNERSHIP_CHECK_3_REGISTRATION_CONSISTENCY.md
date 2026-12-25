# Check 3: Registration Consistency
## Verify Profile and Customer Creation Are Transactional or Safely Recoverable

### Current Problem

The existing registration flow (app/(site)/register/page.tsx) creates profile and customer in separate steps:

```typescript
// Step 1: Create auth user
const { data: authData } = await supa.auth.signUp({ email, password });

// Step 2: Create profile (separate insert)
const { error: profileError } = await supa.from("profiles").insert({ ... });

// Step 3: Create customer record (separate insert)
const { error: customerError } = await supa.from("customers").insert({ ... });
```

**Risk:** If profile creation succeeds but customer creation fails, an orphaned profile remains. If customer creation succeeds but profile creation fails, an orphaned customer remains.

### Required Fix: Transactional Registration via Server-Side Function

**File path:** `supabase/migrations/20261224000023_registration_transaction.sql` (new migration)

**SQL implementation:**

```sql
-- =============================================================================
-- Migration 023: Transactional Customer Registration
-- Viruksham Estates — Phase 5 Customer Portal
-- Depends on: 002_profiles_and_auth.sql, 005_crm.sql, 018_customer_portal_rls.sql
-- =============================================================================

-- Server-side function for transactional registration
-- Creates profile AND customer in a single database transaction
-- If either fails, both are rolled back

CREATE OR REPLACE FUNCTION public.register_customer(
  p_auth_user_id UUID,
  p_email TEXT,
  p_full_name TEXT,
  p_phone TEXT
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
SET row_security = off
AS $$
DECLARE
  v_customer_id UUID;
  v_result JSONB;
BEGIN
  -- Step 1: Create profile (customer role)
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (p_auth_user_id, p_email, p_full_name, 'customer')
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = EXCLUDED.full_name,
    updated_at = now();

  -- Step 2: Create customer record with profile_id = auth_user_id
  -- Using UPSERT to handle race conditions (phone UNIQUE)
  INSERT INTO public.customers (id, profile_id, full_name, email, phone, created_by)
  VALUES (p_auth_user_id, p_auth_user_id, p_full_name, p_email, p_phone, p_auth_user_id)
  ON CONFLICT (phone) DO UPDATE SET
    profile_id = EXCLUDED.profile_id,
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    updated_at = now()
  RETURNING id INTO v_customer_id;

  -- Build result
  v_result := jsonb_build_object(
    'success', TRUE,
    'profile_id', p_auth_user_id,
    'customer_id', v_customer_id
  );

  RETURN v_result;
EXCEPTION WHEN OTHERS THEN
  -- Transaction rolls back automatically on error
  RAISE EXCEPTION 'Registration failed: %', SQLERRM;
END;
$$;

-- Grant execute to service_role (called from server-side API route)
REVOKE ALL ON FUNCTION public.register_customer(UUID, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.register_customer(UUID, TEXT, TEXT, TEXT) TO service_role;
```

### Server-Side Registration API Route

**File path:** `app/api/auth/register/route.ts` (new file)

**TypeScript implementation:**

```typescript
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(1).max(100),
  phone: z.string().min(10).max(15),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
    }

    const { email, password, fullName, phone } = parsed.data;

    // Use service_role client for transactional registration
    const supabase = await createClient();

    // Step 1: Create auth user
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/confirm`,
      },
    });

    if (authError || !authData.user) {
      return NextResponse.json({ error: authError?.message || "Auth creation failed" }, { status: 400 });
    }

    // Step 2: Transactional profile + customer creation via DB function
    const { data: result, error: regError } = await supabase
      .rpc("register_customer", {
        p_auth_user_id: authData.user.id,
        p_email: email,
        p_full_name: fullName,
        p_phone: phone,
      });

    if (regError) {
      // Registration failed — auth user exists but profile/customer not created
      // Recovery: user can retry registration; ON CONFLICT handles duplicates
      return NextResponse.json({ error: regError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, ...result }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Registration failed" }, { status: 500 });
  }
}
```

### Recovery Mechanism

If registration fails mid-way:
1. **Auth user exists but profile/customer missing:** User can retry registration. The `ON CONFLICT` clauses handle idempotency.
2. **Profile exists but customer missing:** The `register_customer` function uses `ON CONFLICT` to safely re-create or update the customer record.
3. **Orphaned profile:** The `ON CONFLICT (id) DO UPDATE` on profiles ensures profile is always up to date.
4. **Phone uniqueness:** The `ON CONFLICT (phone)` clause prevents duplicate customer records for the same phone number.

### Limitations

- Current browser-side registration (app/(site)/register/page.tsx) does NOT use this transactional approach
- Migration 023 and API route not yet created — they are proposed for implementation
- The `register_customer` function requires `service_role` key access, which must be kept server-side only
- Existing registration flow will need to be updated to call the new API route instead of browser-side inserts