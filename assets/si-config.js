/*
 * Sparkling Jewelry - Sparkling Intelligence product cards (si-jewelry.html)
 *
 * WHERE TO PASTE THE KEY
 * ----------------------
 * Paste the Supabase ANON (public) key between the quotes on the SUPABASE_ANON_KEY line below.
 * Supabase dashboard > Project Settings > API > "anon" "public" key (or the "publishable" key).
 *
 * That is the ONLY secret-shaped value this page may ever hold. It is public by design: it can only
 * read the view public.si_products_public and sign pictures of shown products (see
 * docs/BRIDGE_CONTRACT.md in Sparkling Intelligence). NEVER paste the service_role key here.
 *
 * While SUPABASE_ANON_KEY is empty, the page runs on the labelled SAMPLE fixture
 * (data/si-products.sample.json) so the cards can be previewed. Once a key is present the page
 * reads live data only and never falls back to the sample.
 */
window.SI_CONFIG = {
  SUPABASE_URL: "https://bgpwqlkahkvusfoafxci.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_6eqewapOfijAoCdi5JK1wg_UrKjmvgn" // <- paste the anon key between these quotes
};
