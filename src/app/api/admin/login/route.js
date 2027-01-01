import { NextResponse } from "next/server";
import { ADMIN_COOKIE, adminCookieOptions, adminCredentials, createAdminToken, credentialsMatch } from "@/lib/admin/auth";

export async function POST(request) {
  try {
    const body = await request.json();
    const credentials = adminCredentials();
    if (!credentials.username || !credentials.password) {
      return NextResponse.json({ error: "Login admin produksi memerlukan ADMIN_USERNAME dan ADMIN_PASSWORD." }, { status: 503 });
    }
    if (!credentialsMatch(body.username, body.password)) {
      return NextResponse.json({ error: "Username atau password admin salah." }, { status: 401 });
    }
    const response = NextResponse.json({ ok: true, username: credentials.username });
    response.cookies.set(ADMIN_COOKIE, createAdminToken(credentials.username), adminCookieOptions);
    return response;
  } catch {
    return NextResponse.json({ error: "Body login harus berupa JSON yang valid." }, { status: 400 });
  }
}
