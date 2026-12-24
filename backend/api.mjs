// First-party API routes for AI Label Remover. The Worker routes /api/* here
// before the assets layer; every answer is JSON the site's own pages consume.

const CORS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: CORS });
}

async function readBody(request) {
  const type = request.headers.get("content-type") ?? "";
  try {
    if (type.includes("application/json")) return await request.json();
    const form = await request.formData();
    return Object.fromEntries(form.entries());
  } catch {
    return {};
  }
}

// ---------------------------------------------------------------- contact ---
export async function handleContact(request, env) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (!env.DB) return json({ error: "database_missing" }, 503);
  const body = await readBody(request);
  const email = String(body.email ?? "").trim();
  const message = String(body.message ?? "").trim();
  const name = String(body.name ?? "").trim().slice(0, 120);
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ ok: false, error: "Please enter a valid email address so we can reply." }, 400);
  }
  if (!message || message.length < 2) {
    return json({ ok: false, error: "Please write your message." }, 400);
  }
  if (message.length > 5000) {
    return json({ ok: false, error: "Your message is too long (5000 characters max)." }, 400);
  }
  const id = "msg_" + crypto.randomUUID().replaceAll("-", "").slice(0, 16);
  await env.DB.prepare(
    "INSERT INTO shipsite_contact_messages (id, path, payload) VALUES (?, ?, ?)"
  )
    .bind(
      id,
      String(body.path ?? "").slice(0, 200),
      JSON.stringify({ name, email, message })
    )
    .run();
  return json({ ok: true, id, message: "Thanks — your message is stored and we will reply by email." });
}

// ----------------------------------------------------------------- events ---
export async function handleEvents(request, env) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (!env.DB) return json({ ok: true }); // aggregate mode without storage stays silent
  const body = await readBody(request);
  const name = String(body.name ?? "").slice(0, 80);
  if (!name) return json({ error: "missing_name" }, 400);
  const props = typeof body.props === "object" && body.props ? body.props : {};
  if (env.SHIPSITE_EVENT_VERSION) props.site_version_id = env.SHIPSITE_EVENT_VERSION;
  // Aggregate mode: identifiers never reach storage.
  delete props.attempt_id;
  const sid = env.SHIPSITE_AGGREGATE_EVENTS === "1" ? "" : String(body.sid ?? "").slice(0, 64);
  await env.DB.prepare("INSERT INTO shipsite_events (name, path, props, sid) VALUES (?, ?, ?, ?)")
    .bind(name, String(body.path ?? "").slice(0, 200), JSON.stringify(props).slice(0, 2000), sid)
    .run();
  return json({ ok: true });
}

// -------------------------------------------------------------- payments ---
// Stripe is the contract's provider. Without keys bound the routes answer
// 503 and the pages keep checkout controls disabled.
function stripeKey(env) {
  return env.STRIPE_SECRET_KEY ?? "";
}
function stripeMode(env) {
  const key = stripeKey(env);
  return key.startsWith("sk_live_") || key.startsWith("rk_live_") ? "live" : key ? "test" : "none";
}

// Tier ids and prices mirror the pricing contract and content/pricing.json.
const TIERS = {
  free: { tier: "free", label: "Free", amountUsd: 0, period: null },
  creator: { tier: "creator", label: "Creator", amountUsd: 7, period: "month" },
  "creator-annual": { tier: "creator", label: "Creator", amountUsd: 70, period: "year" },
  studio: { tier: "studio", label: "Studio", amountUsd: 19, period: "month" },
  "studio-annual": { tier: "studio", label: "Studio", amountUsd: 190, period: "year" },
};

export function payStatus(env) {
  const mode = stripeMode(env);
  return {
    ready: mode !== "none",
    keysBound: mode !== "none",
    mode: mode === "none" ? "setup" : mode,
    project: env.SHIPSITE_PROJECT_ID ?? "",
    provider: "stripe",
  };
}

export function payPlans(env) {
  const status = payStatus(env);
  return {
    ...status,
    plans: [
      {
        tier: "free",
        label: "Free",
        price: 0,
        period: "month",
        features: ["Browser-only stripping, nothing uploaded", "JPEG, PNG and WebP", "All metadata readouts", "C2PA presence check"],
      },
      {
        tier: "creator",
        label: "Creator",
        price: 7,
        period: "month",
        intro: { firstPeriodUsd: 1, note: "First month $1, then $7/mo" },
        annual: { price: 70, period: "year" },
        features: ["Batch stripping — up to 50 images at once", "Images up to 100 MB", "Video stripping (MP4/MOV, up to 10 min / 500 MB)", "Full EXIF/IPTC/XMP wipe report", "Email support"],
      },
      {
        tier: "studio",
        label: "Studio",
        price: 19,
        period: "month",
        annual: { price: 190, period: "year" },
        features: ["Batch stripping — up to 200 images at once", "Video up to 30 min / 1 GB", "Automated re-check after strip", "API access", "Priority support"],
      },
    ],
  };
}

async function stripeCall(env, path, params) {
  const key = stripeKey(env);
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/x-www-form-urlencoded",
      "idempotency-key": crypto.randomUUID(),
    },
    body: new URLSearchParams(params).toString(),
  });
  return { status: res.status, data: await res.json() };
}

export async function payRoute(request, env, path, searchParams) {
  const plan = searchParams.get("plan") ?? "";
  const tier = TIERS[plan];

  if (path === "plan") return json(payPlans(env));
  if (path === "status") return json(payStatus(env));

  if (path === "checkout") {
    if (!tier || plan === "free") return json({ error: "unknown_plan" }, 400);
    if (stripeMode(env) === "none") return json({ error: "payments_not_configured", message: "Checkout is not connected yet. The Free tool needs no payment." }, 503);
    if (!env.DB) return json({ error: "database_missing" }, 503);
    const priceEnv = `STRIPE_PRICE_${plan.toUpperCase().replace(/-/g, "_")}`;
    const priceId = env[priceEnv];
    if (!priceId) return json({ error: "price_not_mapped", priceEnv }, 503);
    const orderId = crypto.randomUUID();
    const sessionKey = request.headers.get("cookie")?.match(/shipsite_sid=([^;]+)/)?.[1] ?? orderId;
    await env.DB.prepare(
      "INSERT INTO shipsite_orders (id, session_key, project, tier, period, amount_usd, provider, mode) VALUES (?, ?, ?, ?, ?, ?, 'stripe', ?)"
    )
      .bind(orderId, sessionKey, env.SHIPSITE_PROJECT_ID ?? "", tier.tier, tier.period, tier.amountUsd, stripeMode(env))
      .run();
    const origin = new URL(request.url).origin;
    const { status, data } = await stripeCall(env, "checkout/sessions", {
      mode: "subscription",
      "line_items[0][price]": priceId,
      "line_items[0][quantity]": 1,
      success_url: `${origin}/api/pay/return?order=${orderId}`,
      cancel_url: `${origin}/pricing/`,
      client_reference_id: orderId,
      "metadata[shipsite_project_id]": env.SHIPSITE_PROJECT_ID ?? "",
      "metadata[shipsite_order_id]": orderId,
    });
    if (status !== 200 || !data.url) return json({ error: "checkout_failed", detail: data?.error?.message ?? "" }, 502);
    await env.DB.prepare("UPDATE shipsite_orders SET provider_order_id = ?, status = 'redirected' WHERE id = ?").bind(data.id, orderId).run();
    return Response.redirect(data.url, 303);
  }

  if (path === "return") {
    const orderId = searchParams.get("order") ?? "";
    if (!env.DB || !orderId) return json({ error: "unknown_order" }, 400);
    const row = await env.DB.prepare("SELECT * FROM shipsite_orders WHERE id = ?").bind(orderId).first();
    if (!row) return json({ error: "unknown_order" }, 404);
    // The webhook is the source of truth; a pending order still redirects the
    // buyer back to the tool, which reads entitlements from /api/pay/plan.
    return Response.redirect(`${new URL(request.url).origin}/pricing/?order=${encodeURIComponent(orderId)}`, 303);
  }

  if (path === "portal") {
    if (stripeMode(env) === "none") return json({ error: "payments_not_configured" }, 503);
    const sessionId = searchParams.get("session") ?? "";
    const { status, data } = await stripeCall(env, "billing_portal/sessions", {
      customer: searchParams.get("customer") ?? "",
      return_url: `${new URL(request.url).origin}/pricing/`,
      ...(sessionId ? {} : {}),
    });
    if (status !== 200 || !data.url) return json({ error: "portal_failed" }, 502);
    return Response.redirect(data.url, 303);
  }

  if (path === "webhook") {
    // Signature verification uses STRIPE_WEBHOOK_SECRET; until the owner adds
    // it we acknowledge without side effects rather than granting blindly.
    if (!env.STRIPE_WEBHOOK_SECRET) return json({ received: true, verified: false });
    const payload = await request.text();
    const sig = request.headers.get("stripe-signature") ?? "";
    const parts = Object.fromEntries(sig.split(",").map((p) => p.split("=")));
    const expected = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.STRIPE_WEBHOOK_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const mac = await crypto.subtle.sign("HMAC", expected, new TextEncoder().encode(`${parts.t ?? ""}.${payload}`));
    const hex = [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
    if (hex !== parts.v1) return json({ error: "bad_signature" }, 400);
    const event = JSON.parse(payload);
    if (event.type === "checkout.session.completed" && env.DB) {
      const orderId = event.data?.object?.client_reference_id ?? event.data?.object?.metadata?.shipsite_order_id ?? "";
      const paid = (event.data?.object?.amount_total ?? 0) / 100;
      if (orderId) {
        const row = await env.DB.prepare("SELECT * FROM shipsite_orders WHERE id = ?").bind(orderId).first();
        if (row && row.status !== "paid" && Math.abs(paid - row.amount_usd) < 0.01) {
          await env.DB.prepare("UPDATE shipsite_orders SET status = 'paid', updated_at = datetime('now') WHERE id = ? AND status != 'paid'").bind(orderId).run();
        }
      }
    }
    return json({ received: true });
  }

  return json({ error: "not_found" }, 404);
}
