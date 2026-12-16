// /api/cafejeudi — Café Jeudi bedienen vanuit de redactie-app op nieuws.infofrankrijk.com/redactie
// (besluit opdrachtgever 16-12-2026: één adres voor de redactie). Alleen server naar server, met
// Authorization: Bearer <NV_REDACTIE_SECRET>, de sleutel die beide projecten al delen. Geen CORS:
// een browser hoort hier niet te komen. Zonder sleutel in de omgeving is de route dicht.
//
//   POST { actie: "zet", ja: true|false }   Café Jeudi gaat door of niet (zoals api/review.js "cafejeudi")
//   POST { actie: "banner", velden: {...} } tekst, tijd, knop en kleur; alle andere velden, ook aan en
//                                           aanTot, komen uit het bestaande record
// Lezen gaat via de openbare GET /api/banner.
import crypto from "node:crypto";
import { setJSON, kvBeschikbaar } from "../lib/store.js";
import { valideer, effectieveStand, eerstvolgende, cafeJeudiZetten } from "../lib/banner.js";
import { leesBannerStrikt, KV_SLEUTEL_BANNER } from "../lib/banner-opslag.js";
import { sleutel } from "../lib/redactie-nv.js";

function sleutelKlopt(req) {
  const verwacht = sleutel();
  if (!verwacht) return false;
  const a = Buffer.from(String((req.headers && req.headers.authorization) || ""));
  const b = Buffer.from("Bearer " + verwacht);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function leesBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  try { return JSON.parse(req.body || "{}"); } catch { return {}; }
}

// Alleen deze velden zijn te wijzigen; een veld dat ontbreekt houdt zijn oude waarde.
export function metVelden(record, v) {
  const tekst = (x, oud) => (typeof x === "string" ? x.trim() : oud);
  const w = record.wekelijks || { weekdag: 4, begin: "18:00", eind: "19:30" };
  return {
    ...record,
    titel: tekst(v.titel, record.titel) || record.titel,
    uitleg: tekst(v.uitleg, record.uitleg),
    kleur: tekst(v.kleur, record.kleur) || record.kleur,
    wekelijks: { ...w, begin: tekst(v.begin, w.begin) || w.begin, eind: tekst(v.eind, w.eind) || w.eind },
    knop: { tekst: tekst(v.knopTekst, record.knop.tekst) || record.knop.tekst, url: tekst(v.knopUrl, record.knop.url) },
  };
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  if (!sleutelKlopt(req)) return res.status(401).json({ ok: false, fout: "Niet toegestaan." });
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return res.status(405).json({ ok: false, fout: "Alleen POST." }); }
  const body = leesBody(req);
  if (body.actie !== "zet" && body.actie !== "banner") return res.status(400).json({ ok: false, fout: "Onbekende actie." });
  if (!kvBeschikbaar()) return res.status(503).json({ ok: false, fout: "De opslag is nu niet bereikbaar; er is niets gewijzigd." });
  let record;
  try { ({ record } = await leesBannerStrikt()); }
  catch { return res.status(503).json({ ok: false, fout: "De huidige stand kon niet worden gelezen; er is niets gewijzigd." }); }
  const uitslag = body.actie === "zet"
    ? cafeJeudiZetten(record, body.ja)
    : valideer(metVelden(record, body.velden && typeof body.velden === "object" ? body.velden : {}));
  if (!uitslag.ok) return res.status(400).json({ ok: false, fout: uitslag.fout });
  try { await setJSON(KV_SLEUTEL_BANNER, uitslag.record); }
  catch { return res.status(503).json({ ok: false, fout: "Opslaan mislukt; er is niets gewijzigd." }); }
  const stand = effectieveStand(uitslag.record);
  return res.status(200).json({ ok: true, aan: stand.aan, datum: stand.datum, volgende: eerstvolgende(uitslag.record) });
}
