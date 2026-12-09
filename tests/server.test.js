import { test, after } from "node:test";
import assert from "node:assert/strict";
import { servidor, resolver } from "../server.js";

const base = await new Promise((ok) => servidor.listen(0, () => ok(`http://127.0.0.1:${servidor.address().port}`)));
after(() => servidor.close());

test("solo expone archivos públicos", () => {
  assert.ok(resolver("/"));
  assert.ok(resolver("/carrito.html"));
  assert.ok(resolver("/assets/css/styles.css"));
  assert.ok(resolver("/src/app.js"));
  assert.ok(resolver("/admin").endsWith("admin.html"));
  assert.ok(resolver("/carrito").endsWith("carrito.html"));
  for (const r of ["/supabase/schema.sql", "/docs/GETNET.md", "/package.json", "/server.js", "/.git/config", "/../etc/passwd", "/assets/../server.js", "/%2e%2e/server.js", "/tests/server.test.js", "/.github/workflows/ci.yml"]) {
    assert.equal(resolver(r), null, r);
  }
});

test("sirve la tienda comprimida, con ETag y encabezados de seguridad", async () => {
  const r = await fetch(`${base}/`, { headers: { "accept-encoding": "br" } });
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("content-encoding"), "br");
  assert.equal(r.headers.get("x-content-type-options"), "nosniff");
  assert.match(await r.text(), /JJ DETAILING/);
  const r2 = await fetch(`${base}/`, { headers: { "if-none-match": r.headers.get("etag") } });
  assert.equal(r2.status, 304);
});

test("archivos privados y rutas inexistentes dan 404", async () => {
  for (const ruta of ["/supabase/schema.sql", "/docs/ADMINISTRADOR.md", "/no-existe.html"]) {
    const r = await fetch(base + ruta);
    assert.equal(r.status, 404, ruta);
  }
  assert.equal((await fetch(`${base}/salud`)).status, 200);
});
