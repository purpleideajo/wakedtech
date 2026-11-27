// Clears the dashboard session cookies and returns to the CMS login.

export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);
  const headers = {
    "Set-Cookie": [
      "wt_cms_token=; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=0",
      "decap_oauth_state=; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=0"
    ].join(", "),
    Location: "/admin/",
    "Cache-Control": "no-store"
  };
  return new Response(null, { status: 302, headers });
}
