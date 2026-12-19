import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const SEED_SECRET = Deno.env.get("SEED_SECRET") ?? "";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-seed-secret",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
    },
  });
}

function monthsAgoDate(monthsAgo: number) {
  const d = new Date();
  d.setMonth(d.getMonth() - monthsAgo);
  return d;
}

function randInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pseudoEmailFromPhoneE164(phoneE164: string) {
  const normalized = phoneE164.replace("+", "").replace(/\D/g, "");
  return `phone${normalized}@ftth.com`;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-seed-secret", "Access-Control-Allow-Methods": "POST, OPTIONS" } });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "method_not_allowed" }, 405);
  }

  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    return jsonResponse({ error: "missing_env" }, 500);
  }

  const providedSecret = req.headers.get("x-seed-secret") ?? "";
  if (!SEED_SECRET || providedSecret !== SEED_SECRET) {
    return jsonResponse({ error: "forbidden" }, 403);
  }

  const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  try {
    const body = await req.json().catch(() => ({}));
    const count = Number(body?.count ?? 10);

    const results: Array<Record<string, unknown>> = [];

    for (let i = 0; i < count; i++) {
      const monthsAgo = randInt(2, 12);
      const createdAt = monthsAgoDate(monthsAgo);
      const phone8 = `${randInt(2, 4)}${randInt(0, 9)}${randInt(0, 9)}${randInt(0, 9)}${randInt(0, 9)}${randInt(0, 9)}${randInt(0, 9)}${randInt(0, 9)}`;
      const phoneE164 = `+222${phone8}`;
      const email = pseudoEmailFromPhoneE164(phoneE164);
      const pin = String(randInt(100000, 999999));

      const { data: createdUser, error: createErr } = await admin.auth.admin.createUser({
        email,
        password: pin,
        email_confirm: true,
        user_metadata: { phone: phoneE164, full_name: `Client Demo ${i + 1}` },
      });

      if (createErr || !createdUser?.user?.id) {
        results.push({ index: i, ok: false, step: "create_user", error: createErr ?? "no_user_id" });
        continue;
      }

      const userId = createdUser.user.id;

      const pkg = i % 3 === 0 ? "100 Mbps - 1500 MRU/mois" : i % 3 === 1 ? "200 Mbps - 2500 MRU/mois" : "500 Mbps - 4000 MRU/mois";

      const identityUrl = `demo/${userId}/identity.jpg`;
      const billUrl = `demo/${userId}/bill.jpg`;

      const { data: sub, error: subErr } = await admin
        .from("subscriptions")
        .insert({
          user_id: userId,
          type: "FTTH",
          full_name: `Client Demo ${i + 1}`,
          phone1: phone8,
          phone2: null,
          email: null,
          nni: `NNI-DEMO-${String(i + 1).padStart(3, "0")}`,
          identity_type: "Carte d'identité nationale",
          identity_photo_url: identityUrl,
          bill_type: "SOMELEC",
          bill_photo_url: billUrl,
          address: `Nouakchott - Adresse Demo ${i + 1}`,
          gps_latitude: 18.0735,
          gps_longitude: -15.9582,
          package: pkg,
          status: "active",
          created_at: createdAt.toISOString(),
          updated_at: createdAt.toISOString(),
          has_ip_publique: true,
          ip_publique_fee: 300,
          has_voip: true,
          voip_fee: 200,
          voip_number: `2${randInt(0, 9)}${randInt(0, 9)}${randInt(0, 9)}${randInt(0, 9)}${randInt(0, 9)}${randInt(0, 9)}${randInt(0, 9)}`,
        })
        .select("id")
        .single();

      if (subErr || !sub?.id) {
        results.push({ index: i, ok: false, step: "insert_subscription", user_id: userId, error: subErr ?? "no_subscription" });
        continue;
      }

      const subscriptionId = sub.id as string;

      const { error: srErr } = await admin.from("service_requests").insert([
        {
          user_id: userId,
          subscription_id: subscriptionId,
          request_type: "ip_publique",
          status: "termine",
          monthly_fee: 300,
          ip_address: `41.188.${randInt(0, 255)}.${randInt(1, 254)}`,
          created_at: createdAt.toISOString(),
          updated_at: createdAt.toISOString(),
          completed_at: new Date(createdAt.getTime() + 7 * 24 * 3600 * 1000).toISOString(),
        },
        {
          user_id: userId,
          subscription_id: subscriptionId,
          request_type: "voip",
          status: "termine",
          monthly_fee: 200,
          voip_number: `2${randInt(0, 9)}${randInt(0, 9)}${randInt(0, 9)}${randInt(0, 9)}${randInt(0, 9)}${randInt(0, 9)}${randInt(0, 9)}`,
          created_at: createdAt.toISOString(),
          updated_at: createdAt.toISOString(),
          completed_at: new Date(createdAt.getTime() + 10 * 24 * 3600 * 1000).toISOString(),
        },
        {
          user_id: userId,
          subscription_id: subscriptionId,
          request_type: "achat_modem",
          status: "en_cours",
          notes: "Achat modem (demo)",
          created_at: createdAt.toISOString(),
          updated_at: createdAt.toISOString(),
        },
        {
          user_id: userId,
          subscription_id: subscriptionId,
          request_type: "transfert_ligne",
          status: "en_cours",
          notes: "Transfert ligne (demo)",
          new_address: `Nouakchott - Nouvelle adresse Demo ${i + 1}`,
          new_gps_coordinates: "18.0735,-15.9582",
          created_at: createdAt.toISOString(),
          updated_at: createdAt.toISOString(),
        },
      ]);

      if (srErr) {
        results.push({ index: i, ok: false, step: "insert_service_requests", user_id: userId, subscription_id: subscriptionId, error: srErr });
        continue;
      }

      const basePrice = pkg.includes("100") ? 1500 : pkg.includes("200") ? 2500 : 4000;
      const total = basePrice + 300 + 200;

      const periodStart = new Date(createdAt);
      periodStart.setDate(23);
      const periodEnd = new Date(periodStart);
      periodEnd.setMonth(periodEnd.getMonth() + 1);
      periodEnd.setDate(22);

      const pdfPath = `${userId}/FAC-DEMO-${String(i + 1).padStart(3, "0")}.pdf`;

      const { error: facErr } = await admin.from("factures").insert({
        user_id: userId,
        subscription_id: subscriptionId,
        facture_type: "mensuel",
        montant_base: basePrice,
        montant_ip_publique: 300,
        montant_voip: 200,
        montant_autres: 0,
        montant_total: total,
        status: "en_attente",
        date_emission: createdAt.toISOString(),
        date_echeance: periodEnd.toISOString(),
        periode_debut: periodStart.toISOString().slice(0, 10),
        periode_fin: periodEnd.toISOString().slice(0, 10),
        details: [
          { description: `Abonnement FTTH ${pkg}`, quantite: 1, prix_unitaire: basePrice, total: basePrice },
          { description: "IP Publique", quantite: 1, prix_unitaire: 300, total: 300 },
          { description: "Service VoIP", quantite: 1, prix_unitaire: 200, total: 200 },
        ],
        pdf_url: pdfPath,
        created_at: createdAt.toISOString(),
        updated_at: createdAt.toISOString(),
      });

      if (facErr) {
        results.push({ index: i, ok: false, step: "insert_facture", user_id: userId, subscription_id: subscriptionId, error: facErr });
        continue;
      }

      results.push({
        index: i,
        ok: true,
        user_id: userId,
        phone: phoneE164,
        email,
        pin,
        subscription_id: subscriptionId,
        pdf_url: pdfPath,
        connected_since_months: monthsAgo,
      });
    }

    return jsonResponse({ ok: true, count: results.length, results });
  } catch (e) {
    return jsonResponse({ error: "unexpected", details: String(e) }, 500);
  }
});
