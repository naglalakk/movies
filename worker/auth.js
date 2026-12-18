// Decides whether the caller may use the API. In production the site sits behind Cloudflare Access, which
// adds a signed JWT to every request. We verify that signature ourselves, because a
// plain email header could be forged if Access were ever misconfigured.

const decode = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const parse = (s) => JSON.parse(new TextDecoder().decode(decode(s)));

let certs = { at: 0, keys: [] };

async function accessKeys(teamDomain) {
  if (Date.now() - certs.at > 3600_000) {
    const res = await fetch(`https://${teamDomain}/cdn-cgi/access/certs`);
    if (!res.ok) throw new Error('could not fetch Access certs');
    certs = { at: Date.now(), keys: (await res.json()).keys };
  }
  return certs.keys;
}

async function emailFromAccess(request, env) {
  const jwt = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!jwt || !env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) return null;

  const [h, p, s] = jwt.split('.');
  if (!s) return null;
  const jwk = (await accessKeys(env.ACCESS_TEAM_DOMAIN)).find((k) => k.kid === parse(h).kid);
  if (!jwk) return null;

  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const valid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, decode(s), new TextEncoder().encode(`${h}.${p}`));
  if (!valid) return null;

  const claims = parse(p);
  const aud = [].concat(claims.aud);
  if (claims.exp * 1000 < Date.now()) return null;
  if (claims.iss !== `https://${env.ACCESS_TEAM_DOMAIN}`) return null;
  if (!aud.includes(env.ACCESS_AUD)) return null;
  return claims.email ?? null;
}

/** True when the caller may use the API. Cloudflare Access decides who is allowed in. */
export async function isAllowed(request, env) {
  // DEV_NO_AUTH only exists in .dev.vars, never in production.
  if (env.DEV_NO_AUTH) return true;
  return Boolean(await emailFromAccess(request, env).catch(() => null));
}
