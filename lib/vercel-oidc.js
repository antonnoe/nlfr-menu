// Vaststellen dat een verzoek van het forum (Vercel-project nlfr-v2, productie) komt, zonder gedeelde sleutel.
// Vercel geeft elk project een ondertekend, kort geldig bewijs (OIDC). Hier wordt de handtekening nagekeken met
// de openbare sleutels van Vercel, en of het bewijs van precies dat project in productie is. Bij twijfel: nee.
import crypto from "node:crypto";

const TEAM = "anton-noes-projects";
const OWNER_ID = "team_5saWjf4DUU9acQZyDC3Jzjii";
const PROJECT_ID = "prj_zdBirmgmKX1QTHACRsgPR8xD7EYN"; // nlfr-v2
const UITGEVERS = ["https://oidc.vercel.com/" + TEAM, "https://oidc.vercel.com"];
const SLEUTELS_GELDIG_MS = 60 * 60 * 1000;

const bewaard = new Map(); // uitgever -> { op, keys }

async function sleutelsVan(uitgever, vers, haal) {
  const b = bewaard.get(uitgever);
  if (b && !vers && Date.now() - b.op < SLEUTELS_GELDIG_MS) return b.keys;
  const r = await haal(uitgever + "/.well-known/jwks", { signal: AbortSignal.timeout(4000) });
  if (!r.ok) throw new Error("jwks " + r.status);
  const keys = (await r.json()).keys;
  if (!Array.isArray(keys)) throw new Error("jwks onleesbaar");
  bewaard.set(uitgever, { op: Date.now(), keys });
  return keys;
}

const deel = (s) => JSON.parse(Buffer.from(s, "base64url").toString("utf8"));

/** true als `token` een geldig bewijs is van het forum in productie. Nooit een fout. */
export async function isForum(token, { haal = globalThis.fetch, nu = Date.now() } = {}) {
  try {
    if (typeof token !== "string" || token.length > 5000) return false;
    const d = token.split(".");
    if (d.length !== 3) return false;
    const kop = deel(d[0]), c = deel(d[1]);
    if (kop.alg !== "RS256" || !kop.kid || !UITGEVERS.includes(c.iss)) return false;
    if (c.owner_id !== OWNER_ID || c.project_id !== PROJECT_ID || c.environment !== "production") return false;
    if (![].concat(c.aud).includes("https://vercel.com/" + TEAM)) return false;
    const s = nu / 1000;
    if (!(typeof c.exp === "number" && c.exp > s) || (typeof c.nbf === "number" && c.nbf > s + 60)) return false;
    const zoek = (keys) => keys.find((k) => k.kid === kop.kid && k.kty === "RSA");
    const jwk = zoek(await sleutelsVan(c.iss, false, haal)) || zoek(await sleutelsVan(c.iss, true, haal));
    if (!jwk) return false;
    return crypto.verify("RSA-SHA256", Buffer.from(d[0] + "." + d[1]), crypto.createPublicKey({ key: jwk, format: "jwk" }), Buffer.from(d[2], "base64url"));
  } catch {
    return false;
  }
}
export const vergeetSleutels = () => bewaard.clear();
