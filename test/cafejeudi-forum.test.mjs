// De schakelaar vanuit het beheer van Nederlanders.fr en de donderdagen die vervallen (31-12-2026). Niets live.
import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
process.env.KV_REST_API_URL = "https://kv.test.invalid";
process.env.KV_REST_API_TOKEN = "test-token";
process.env.NV_REDACTIE_SECRET = "gedeelde-testsleutel";
const { default: route } = await import("../api/cafejeudi.js");
const { default: banner } = await import("../api/banner.js");
const { STANDAARD, cafeJeudiZetten, donderdagStand, vervallenDatums, valideer } = await import("../lib/banner.js");
const { isForum, vergeetSleutels } = await import("../lib/vercel-oidc.js");

const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
const vreemd = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: "jwk" }), kid: "k1", alg: "RS256" };
const goed = () => ({ iss: "https://oidc.vercel.com/anton-noes-projects", aud: "https://vercel.com/anton-noes-projects", owner_id: "team_5saWjf4DUU9acQZyDC3Jzjii", project_id: "prj_zdBirmgmKX1QTHACRsgPR8xD7EYN", environment: "production", exp: Date.now() / 1000 + 600 });
const maak = (claims, kop = {}, k = privateKey) => {
  const e = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const t = e({ alg: "RS256", kid: "k1", ...kop }) + "." + e(claims);
  return t + "." + crypto.sign("RSA-SHA256", Buffer.from(t), k).toString("base64url");
};
const oud = globalThis.fetch;
let kv;
test.beforeEach(() => {
  vergeetSleutels();
  kv = JSON.stringify({ ...STANDAARD, aan: false });
  globalThis.fetch = async (u, o) => {
    if (String(u).includes("jwks")) return { ok: true, json: async () => ({ keys: [jwk] }) };
    const a = JSON.parse(o.body);
    if (String(a[0]).toUpperCase() === "SET") kv = a[2];
    return { ok: true, status: 200, json: async () => ({ result: a[0].toUpperCase() === "SET" ? "OK" : kv }), text: async () => "" };
  };
});
test.after(() => { globalThis.fetch = oud; });
async function roep(h, method, auth, body) {
  const res = { setHeader() {}, status(c) { this.code = c; return this; }, json(b) { this.b = b; return this; }, end() { return this; } };
  await h({ method, headers: auth ? { authorization: "Bearer " + auth } : {}, body }, res);
  return res;
}

test("bewijs van Vercel: alleen het forum in productie, geldig en echt ondertekend", async () => {
  assert.equal(await isForum(maak(goed())), true);
  for (const [k, v] of Object.entries({ iss: "https://kwaad.example", aud: "iets", owner_id: "team_x", project_id: "prj_x", environment: "preview", exp: 1 })) {
    assert.equal(await isForum(maak({ ...goed(), [k]: v })), false, k);
  }
  assert.equal(await isForum(maak(goed(), {}, vreemd.privateKey)), false, "andere handtekening");
  assert.equal(await isForum(maak(goed(), { alg: "none" })), false);
  assert.equal(await isForum(maak(goed(), { kid: "onbekend" })), false);
  for (const x of ["", null, "a.b.c", "x"]) assert.equal(await isForum(x), false);
});

test("het forum mag zetten en proeven, niet de bannertekst wijzigen", async () => {
  const t = maak(goed());
  assert.equal((await roep(route, "POST", t, { actie: "proef" })).code, 200);
  assert.equal((await roep(route, "POST", t, { actie: "banner", velden: { titel: "x" } })).code, 400);
  assert.equal((await roep(route, "POST", maak({ ...goed(), environment: "preview" }), { actie: "proef" })).code, 401);
  const { b } = await roep(banner, "GET");
  assert.equal(b.donderdag.stand, "open");
  assert.equal((await roep(route, "POST", t, { actie: "zet", ja: false, datum: "2020-01-02" })).code, 409);
  const nee = await roep(route, "POST", t, { actie: "zet", ja: false, datum: b.donderdag.datum });
  assert.deepEqual(nee.b.donderdag, { datum: b.donderdag.datum, stand: "nee" });
  assert.ok((await roep(banner, "GET")).b.vervallen.includes(b.donderdag.datum));
  const ja = await roep(route, "POST", t, { actie: "zet", ja: true, datum: b.donderdag.datum });
  assert.deepEqual(ja.b.donderdag, { datum: b.donderdag.datum, stand: "ja" });
  assert.ok(!(await roep(banner, "GET")).b.vervallen.includes(b.donderdag.datum));
});

test("nee geldt alleen voor die ene donderdag; de week erna staat weer open", () => {
  const ma = new Date("2027-01-04T10:00:00Z");
  const u = cafeJeudiZetten({ ...STANDAARD, aan: false }, false, ma);
  assert.deepEqual(u.record.afgezegd, ["2027-01-07"]);
  assert.deepEqual(donderdagStand(u.record, ma), { datum: "2027-01-07", stand: "nee" });
  assert.deepEqual(donderdagStand(u.record, new Date("2027-01-08T10:00:00Z")), { datum: "2027-01-14", stand: "open" });
  assert.deepEqual(vervallenDatums(u.record), ["2026-12-24", "2026-12-31", "2027-01-07"]);
  assert.deepEqual(valideer({ ...u.record, afgezegd: ["x", "2027-01-07"] }).record.afgezegd, ["2027-01-07"]);
});
