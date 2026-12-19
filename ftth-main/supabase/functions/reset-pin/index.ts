import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    },
  });
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
      },
    });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "method_not_allowed" }, 405);
  }

  try {
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !SUPABASE_ANON_KEY) {
      return jsonResponse({ error: "missing_env" }, 500);
    }

    const { phone, otp, new_pin } = await req.json();

    if (!phone || !otp || !new_pin) {
      return jsonResponse({ error: "missing_params" }, 400);
    }

    if (!/^\d{6}$/.test(String(new_pin))) {
      return jsonResponse({ error: "pin_invalid_6_digits" }, 400);
    }

    // 1) Verify OTP with GoTrue using anon key (proves phone ownership)
    const verifyRes = await fetch(`${SUPABASE_URL}/auth/v1/verify`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        type: "sms",
        phone,
        token: otp,
      }),
    });

    if (!verifyRes.ok) {
      const errTxt = await verifyRes.text();
      return jsonResponse({ error: "otp_invalid", details: errTxt }, 401);
    }

    // 2) Use service role to find the user by phone mapping
    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const { data: mapping, error: mapErr } = await admin
      .from("user_phones")
      .select("user_id")
      .eq("phone", phone)
      .maybeSingle();

    if (mapErr) {
      return jsonResponse({ error: "mapping_query_failed", details: mapErr }, 500);
    }

    if (!mapping?.user_id) {
      return jsonResponse({ error: "user_not_found_for_phone" }, 404);
    }

    // 3) Update the user's password to the new PIN
    const { data: updated, error: updErr } = await admin.auth.admin.updateUserById(
      mapping.user_id,
      { password: String(new_pin) },
    );

    if (updErr) {
      return jsonResponse({ error: "update_failed", details: updErr }, 500);
    }

    return jsonResponse({ ok: true, user_id: updated.user?.id ?? mapping.user_id });
  } catch (e) {
    return jsonResponse({ error: "unexpected", details: String(e) }, 500);
  }
});
