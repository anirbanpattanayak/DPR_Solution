/**
 * Supabase public configuration for frontend.
 * Only ANON/PUBLISHABLE keys are exposed here — never SERVICE_ROLE_KEY.
 */
export function getSupabaseConfig() {
  return {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '',
  };
}
