// /api/cafejeudi: bediening vanuit nieuws.infofrankrijk.com/redactie met de gedeelde sleutel. Nagebootste KV, niets live.
import test from "node:test";
import assert from "node:assert/strict";
process.env.KV_REST_API_URL = "https://kv.test.invalid";
process.env.KV_REST_API_TOKEN = "test-token";
process.env.NV_REDACTIE_SECRET = "gedeelde-testsleutel";
const { default: route } = await import("../api/cafejeudi.js");
const { STANDAARD } = await import("../lib/banner.js");

let kv, gezet, kapot;
const oud = globalThis.fetch;
test.beforeEach(() => {
  kv = JSON.stringify({ ...STANDAARD, aan: true, aanTot: "2099-01-01", boek: { titel: "Boek", auteur: "A" } }); gezet = 0; kapot = false;
  globalThis.fetch = async (_u, o) => {
    const a = JSON.parse(o.body);
    if (kapot) return { ok: false, status: 500, json: async () => ({}), text: async () => "" };
    if (String(a[0]).toUpperCase() === "SET") { kv = a[2]; gezet++; return { ok: true, status: 200, json: async () => ({ result: "OK" }), text: async () => "" }; }
    return { ok: true, status: 200, json: async () => ({ result: kv }), text: async () => "" };
  };
});
test.after(() => { globalThis.fetch = oud; });
async function roep(body, auth = "Bearer gedeelde-testsleutel", method = "POST") {
  const res = { h: {}, setHeader(k, v) { this.h[k] = v; }, status(c) { this.code = c; return this; }, json(b) { this.b = b; return this; } };
  await route({ method, headers: auth ? { authorization: auth } : {}, body }, res);
  return res;
}
const rec = () => JSON.parse(kv);

test("zonder of met een foute sleutel: 401 en niets geschreven; GET is niet toegestaan", async () => {
  for (const a of ["", "Bearer fout", "gedeelde-testsleutel"]) assert.equal((await roep({ actie: "zet", ja: false }, a)).code, 401);
  assert.equal((await roep({}, undefined, "GET")).code, 405);
  const s = process.env.NV_REDACTIE_SECRET; delete process.env.NV_REDACTIE_SECRET;
  assert.equal((await roep({ actie: "zet", ja: false }, "Bearer ")).code, 401);
  process.env.NV_REDACTIE_SECRET = s;
  assert.equal(gezet, 0);
});
test("nee zet de banner uit, ja zet hem aan voor de eerstvolgende donderdag", async () => {
  let r = await roep({ actie: "zet", ja: false });
  assert.equal(r.code, 200); assert.equal(r.b.aan, false); assert.equal(rec().aanTot, null);
  r = await roep({ actie: "zet", ja: true });
  assert.equal(r.b.aan, true); assert.equal(r.b.datum, rec().aanTot);
  assert.equal((await roep({ actie: "zet", ja: "ja" })).code, 400);
});
test("banner wijzigt alleen de gegeven velden; aan, aanTot en boek blijven staan", async () => {
  const r = await roep({ actie: "banner", velden: { titel: "Kerstcafé", begin: "17:00", knopUrl: "https://meet.example/x", aan: false, aanTot: null } });
  assert.equal(r.code, 200);
  const n = rec();
  assert.equal(n.titel, "Kerstcafé"); assert.equal(n.wekelijks.begin, "17:00"); assert.equal(n.wekelijks.eind, "19:30");
  assert.equal(n.aan, true); assert.equal(n.aanTot, "2099-01-01"); assert.equal(n.boek.titel, "Boek"); assert.equal(n.uitleg, STANDAARD.uitleg);
});
test("ongeldige invoer of een kapotte opslag schrijft niets", async () => {
  assert.equal((await roep({ actie: "banner", velden: { begin: "20:00", eind: "19:00" } })).code, 400);
  assert.equal((await roep({ actie: "banner", velden: { knopUrl: "javascript:alert(1)" } })).code, 400);
  assert.equal((await roep({ actie: "iets" })).code, 400);
  kapot = true;
  assert.equal((await roep({ actie: "zet", ja: true })).code, 503);
  assert.equal(gezet, 0);
});
