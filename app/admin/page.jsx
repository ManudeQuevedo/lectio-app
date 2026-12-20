import AdminConsole from "@/components/admin-console";

export const dynamic = "force-dynamic";
export const metadata = {title:"Admin | Melior", robots:{index:false,follow:false}};

export default function AdminPage() {
  const url = process.env.NEXT_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const key = process.env.NEXT_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";
  let validUrl = false;
  try {
    const parsed = new URL(url);
    validUrl = parsed.protocol === "https:" && parsed.hostname.endsWith(".supabase.co");
  } catch {}
  const valid = validUrl && key.startsWith("sb_publishable_");
  return <AdminConsole config={valid ? { url, key } : null} />;
}
