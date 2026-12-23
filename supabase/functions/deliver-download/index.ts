// =============================================================================
// SUPABASE EDGE FUNCTION: deliver-download
// Deploy with: supabase functions deploy deliver-download
// Set secrets: supabase secrets set SUPABASE_SERVICE_ROLE_KEY=...
//
// How it works (NO forced registration required!):
//   1. Buyer pays on Stripe / Razorpay / Lemon Squeezy / Dodo using their email.
//   2. Payment webhook verifies signature, inserts a row in `public.orders`
//      with a random `download_token`, and emails the buyer:
//      https://YOUR_PROJECT.supabase.co/functions/v1/deliver-download?token=...
//   3. Clicking that link validates the token, checks expiry, creates a
//      60-minute signed URL from the private `product-files` bucket, and
//      redirects the buyer straight to their .zip download!
// =============================================================================

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async (req: Request) => {
  const url = new URL(req.url);
  const token = url.searchParams.get("token");

  if (!token) {
    return new Response("Missing download token", { status: 400 });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    db: { schema: "ams_products" }
  });

  // 1. Verify paid order & token
  const { data: order, error: orderErr } = await supabase
    .from("orders")
    .select("id, status, download_expires_at, downloaded_times, product_id, products(download_file_path, name)")
    .eq("download_token", token)
    .single();

  if (orderErr || !order) {
    return new Response("Invalid download link", { status: 404 });
  }
  if (order.status !== "paid") {
    return new Response("Order is not paid", { status: 403 });
  }
  if (order.download_expires_at && new Date(order.download_expires_at) < new Date()) {
    return new Response("Download link expired. Contact support with your order email for a fresh link.", { status: 410 });
  }

  const filePath = (order as { products?: { download_file_path?: string } }).products?.download_file_path;
  if (!filePath) {
    return new Response("No downloadable file attached to this product yet.", { status: 404 });
  }

  // 2. Generate short-lived signed URL (1 hour)
  const { data: signed, error: signErr } = await supabase.storage
    .from("ams-files")
    .createSignedUrl(filePath, 3600, { download: true });

  if (signErr || !signed?.signedUrl) {
    return new Response("Could not generate download link", { status: 500 });
  }

  // 3. Increment download count (non-blocking)
  await supabase
    .from("orders")
    .update({ downloaded_times: (order.downloaded_times ?? 0) + 1 })
    .eq("id", order.id);

  // 4. Redirect buyer straight to the file download
  return Response.redirect(signed.signedUrl, 302);
});
