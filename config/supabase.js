// =============================================================================
// AMS PRODUCTS — SUPABASE CONFIGURATION
// =============================================================================
// Replace the two values below with your project's URL and anon (public) key
// from Supabase Dashboard -> Settings -> API.
//
// SECURITY: NEVER put your `service_role` secret key in this file.
//           Only the public `anon` key belongs in browser code.
// =============================================================================

window.AMS_SUPABASE_CONFIG = {
  url: "https://zadjywovlasxeecxhurj.supabase.co",
  anonKey: "sb_publishable_XWOmr2I6GxPHYMqTZ198nQ_7So8JzdP",

  // Dedicated Postgres schema inside your existing Supabase project
  schema: "ams_products",

  // Prefixed storage buckets so they never clash with your other app
  publicMediaBucket: "ams-media",    // Public: thumbnails, screenshots, inline images, demo videos
  privateFilesBucket: "ams-files"    // Private: deliverable .zip software archives (signed URLs only!)
};
