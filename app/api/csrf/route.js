import { generateCsrfToken } from "@/lib/server-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const token = generateCsrfToken();
  return Response.json(
    { token },
    { headers: { "Cache-Control": "no-store, private", "X-Content-Type-Options": "nosniff" } }
  );
}
