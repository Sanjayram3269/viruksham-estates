import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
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

    // Use service-role client for auth user creation
    const supabase = await createClient();

    // Step 1: Create auth user via Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost"}/confirm`,
      },
    });

    if (authError) {
      const code = (authError as { code?: string })?.code || "unknown";
      if (code === "email already registered" || code === "user_already_exists") {
        return NextResponse.json({ error: "Email address is already registered" }, { status: 409 });
      }
      return NextResponse.json({ error: authError.message || "Auth creation failed" }, { status: 400 });
    }

    if (!authData.user) {
      return NextResponse.json({ error: "Auth user not found" }, { status: 400 });
    }

    // Check if email already registered (identities empty means email exists in auth)
    // Supabase returns a user object even when email already exists, but identities will be empty
    if (authData.user.identities?.length === 0) {
      return NextResponse.json({ error: "Email address is already registered" }, { status: 409 });
    }

    // Step 2: Transactional profile + customer creation via Postgres function
    // register_customer() is restricted to service_role only.
    // Use the admin client (server-side, service-role key) for this call.
    // The service-role key is never exposed to the browser.
    const adminClient = createAdminClient();

    const { data: result, error: regError } = await adminClient.rpc("register_customer", {
      p_auth_user_id: authData.user.id,
      p_email: email,
      p_full_name: fullName,
      p_phone: phone,
    });

    if (regError) {
      // Registration failed — auth user exists but profile/customer not created.
      // The user can retry; ON CONFLICT clauses in the function handle idempotency.
      // Note: We do NOT delete the auth user here; retry is the safe path.
      const message = regError.message || "Registration failed";
      // Phone conflict (already registered to another account) is a client error
      if (message.includes("phone number is already registered to another account")) {
        return NextResponse.json({ error: "Phone number is already registered to another account" }, { status: 409 });
      }
      return NextResponse.json({ error: message }, { status: 500 });
    }

    // Step 3: Return success
    return NextResponse.json({ success: true, ...result }, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Registration failed" },
      { status: 500 }
    );
  }
}