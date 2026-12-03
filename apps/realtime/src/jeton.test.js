import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import { lireCookie, origineAcceptee, utilisateurDuJeton } from "./jeton.js";

const SECRET = "secret-de-test\n";
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
function signer(charge, secret = SECRET, alg = "HS256") {
  const debut = `${b64({ typ: "JWT", alg })}.${b64(charge)}`;
  return `${debut}.${createHmac("sha256", secret).update(debut).digest("base64url")}`;
}
const dans = (s) => Math.floor(Date.now() / 1000) + s;

test("accepte un jeton d'accès valide", () => {
  assert.equal(utilisateurDuJeton(signer({ sub: "u1", type: "acces", exp: dans(60) }), SECRET), "u1");
});

test("refuse un jeton expiré, d'un autre type ou mal signé", () => {
  assert.equal(utilisateurDuJeton(signer({ sub: "u1", type: "acces", exp: dans(-1) }), SECRET), null);
  assert.equal(utilisateurDuJeton(signer({ sub: "u1", type: "rafraichissement", exp: dans(60) }), SECRET), null);
  assert.equal(utilisateurDuJeton(signer({ sub: "u1", type: "acces", exp: dans(60) }, "autre"), SECRET), null);
  assert.equal(utilisateurDuJeton(signer({ sub: "u1", type: "acces", exp: dans(60) }, SECRET, "none"), SECRET), null);
  assert.equal(utilisateurDuJeton("pas.un.jeton", SECRET), null);
  assert.equal(utilisateurDuJeton(undefined, SECRET), null);
});

test("accepte le même site, refuse les autres", () => {
  const site = "https://alveo.example";
  assert.equal(origineAcceptee({ origin: site }, site), true);
  assert.equal(origineAcceptee({ "sec-fetch-site": "same-origin" }, site), true);
  assert.equal(origineAcceptee({}, site), true);
  assert.equal(origineAcceptee({ origin: "https://pirate.example" }, site), false);
  assert.equal(origineAcceptee({ "sec-fetch-site": "cross-site" }, site), false);
});

test("lit le cookie de session", () => {
  assert.equal(lireCookie("vue=mobile; alveo_session=abc.def; autre=1", "alveo_session"), "abc.def");
  assert.equal(lireCookie(undefined, "alveo_session"), null);
});
