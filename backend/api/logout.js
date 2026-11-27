// Clears the dashboard session cookies and returns to the CMS login.

export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);
  const headers = new Headers({
    Location: "/admin/",
    "Cache-Control": "no-store"
  });
  headers.append("Set-Cookie", "wt_cms_token=; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=0");
  headers.append("Set-Cookie", "decap_oauth_state=; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=0");
  return new Response(null, { status: 302, headers });
}
