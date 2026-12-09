import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "jj-api-"));
process.env.DATOS_DIR = dir;
process.env.ADMIN_PASSWORD = "clave-de-prueba";
const { servidor } = await import("../server.js");
const { _reiniciarParaPruebas } = await import("../api.js");

const base = await new Promise((ok) => servidor.listen(0, () => ok(`http://127.0.0.1:${servidor.address().port}`)));
after(() => { servidor.close(); rmSync(dir, { recursive: true, force: true }); });

const json = (method, body, extra = {}) => ({ method, headers: { "Content-Type": "application/json", ...extra }, body: JSON.stringify(body) });
let cookie = "";
const admin = (ruta, init = {}) => fetch(`${base}/api/admin/${ruta}`, { ...init, headers: { "X-JJ-Admin": "1", Cookie: cookie, ...(init.headers ?? {}) } });

test("catálogo público: productos visibles y sin costos", async () => {
  const r = await fetch(`${base}/api/catalogo`);
  assert.equal(r.status, 200);
  const { productos, config } = await r.json();
  assert.ok(productos.length > 10);
  assert.ok(productos.every((p) => !("costo" in p)));
  assert.equal(config.nombre, "JJ DETAILING");
});

test("el panel exige contraseña", async () => {
  assert.equal((await fetch(`${base}/api/admin/productos`)).status, 401);
  const sesion = await (await fetch(`${base}/api/admin/sesion`)).json();
  assert.deepEqual(sesion, { configurado: true, usuario: null });
  const mal = await fetch(`${base}/api/admin/entrar`, json("POST", { password: "otra" }));
  assert.equal(mal.status, 401);
  const bien = await fetch(`${base}/api/admin/entrar`, json("POST", { password: "clave-de-prueba" }));
  assert.equal(bien.status, 200);
  const sc = bien.headers.get("set-cookie");
  assert.match(sc, /HttpOnly/);
  assert.match(sc, /SameSite=Strict/);
  cookie = sc.split(";")[0];
  assert.equal((await admin("productos")).status, 200);
  // Una cookie alterada no sirve
  const falsa = await fetch(`${base}/api/admin/productos`, { headers: { Cookie: cookie.replace(/.$/, (c) => (c === "A" ? "B" : "A")) } });
  assert.equal(falsa.status, 401);
});

test("los cambios exigen el encabezado anti-CSRF", async () => {
  const r = await fetch(`${base}/api/admin/config`, { ...json("POST", { whatsapp: "56900000000" }), headers: { "Content-Type": "application/json", Cookie: cookie } });
  assert.equal(r.status, 403);
});

test("editar un producto se guarda en disco y se ve en la tienda", async () => {
  const productos = await (await admin("productos")).json();
  const p = productos.find((x) => x.id === "rose-foam-1l");
  const r = await admin("productos", json("POST", { producto: { ...p, precio: 14500, stock: 7, costo: 8000 }, esNuevo: false }));
  assert.equal(r.status, 200);
  const enTienda = (await (await fetch(`${base}/api/catalogo`)).json()).productos.find((x) => x.id === "rose-foam-1l");
  assert.equal(enTienda.precio, 14500);
  assert.equal(enTienda.stock, 7);
  assert.equal(enTienda.costo, undefined);
  // Persistido en el archivo y se recupera tras "reiniciar" el servidor
  const archivo = JSON.parse(readFileSync(join(dir, "tienda.json"), "utf8"));
  assert.equal(archivo.productos.find((x) => x.id === "rose-foam-1l").costo, 8000);
  _reiniciarParaPruebas();
  const tras = (await (await admin("productos")).json()).find((x) => x.id === "rose-foam-1l");
  assert.equal(tras.precio, 14500);
});

test("los productos sin stock no se muestran al cliente", async () => {
  const p = (await (await admin("productos")).json()).find((x) => x.id === "car-wash-1l");
  await admin("productos", json("POST", { producto: { ...p, stock: 0 }, esNuevo: false }));
  assert.ok(!(await (await fetch(`${base}/api/catalogo`)).json()).productos.some((x) => x.id === "car-wash-1l"));
  await admin("productos", json("POST", { producto: { ...p, stock: 3 }, esNuevo: false }));
  assert.ok((await (await fetch(`${base}/api/catalogo`)).json()).productos.some((x) => x.id === "car-wash-1l"));
});

test("crear, ocultar y eliminar productos", async () => {
  const nuevo = { id: "producto-prueba", nombre: "Producto prueba", categoria: "Ceras", precio: 5000, stock: 3, tamano: "", descripcion: "" };
  assert.equal((await admin("productos", json("POST", { producto: nuevo, esNuevo: true }))).status, 200);
  assert.equal((await admin("productos", json("POST", { producto: nuevo, esNuevo: true }))).status, 409);
  assert.equal((await admin("productos", json("POST", { producto: { ...nuevo, visible: false }, esNuevo: false }))).status, 200);
  const tienda = (await (await fetch(`${base}/api/catalogo`)).json()).productos;
  assert.ok(!tienda.some((x) => x.id === "producto-prueba"));
  assert.equal((await admin("productos/producto-prueba", { method: "DELETE" })).status, 200);
  assert.ok(!(await (await admin("productos")).json()).some((x) => x.id === "producto-prueba"));
  assert.equal((await admin("productos", json("POST", { producto: { ...nuevo, id: "../x" }, esNuevo: true }))).status, 400);
});

test("pedido: precio del servidor, stock al marcar pagado y devolución al cancelar", async () => {
  const cliente = { nombre: "Cliente Prueba", telefono: "+56 9 1234 5678", entrega: "retiro" };
  const r = await fetch(`${base}/api/pedidos`, json("POST", { cliente, items: [{ id: "rose-foam-1l", cantidad: 2, precio: 1 }] }));
  assert.equal(r.status, 200);
  const { numero } = await r.json();
  assert.equal(numero, 1);
  const pedido = (await (await admin("pedidos")).json()).find((x) => x.id === numero);
  assert.equal(pedido.total, 29000);
  assert.equal(pedido.estado, "nuevo");

  const stock = async () => (await (await admin("productos")).json()).find((x) => x.id === "rose-foam-1l").stock;
  assert.equal(await stock(), 7);
  assert.equal((await admin(`pedidos/${numero}/estado`, json("POST", { estado: "pagado" }))).status, 200);
  assert.equal(await stock(), 5);
  assert.equal((await admin(`pedidos/${numero}/estado`, json("POST", { estado: "enviado" }))).status, 200);
  assert.equal(await stock(), 5);
  assert.equal((await admin(`pedidos/${numero}/estado`, json("POST", { estado: "cancelado" }))).status, 200);
  assert.equal(await stock(), 7);

  assert.equal((await admin(`pedidos/${numero}`, json("POST", { empresaEnvio: "Starken", costoEnvio: 4990, seguimiento: "ABC" }))).status, 200);
  const editado = (await (await admin("pedidos")).json()).find((x) => x.id === numero);
  assert.equal(editado.empresaEnvio, "Starken");
  assert.equal(editado.costoEnvio, 4990);

  // No se puede eliminar un producto con pedidos
  assert.equal((await admin("productos/rose-foam-1l", { method: "DELETE" })).status, 409);
});

test("pedido sin stock o con datos inválidos se rechaza", async () => {
  const cliente = { nombre: "Cliente", telefono: "+56912345678", entrega: "retiro" };
  const sinStock = await fetch(`${base}/api/pedidos`, json("POST", { cliente, items: [{ id: "rose-foam-1l", cantidad: 99 }] }));
  assert.equal(sinStock.status, 409);
  assert.match((await sinStock.json()).error, /Stock insuficiente/);
  assert.equal((await fetch(`${base}/api/pedidos`, json("POST", { cliente: { ...cliente, telefono: "1" }, items: [{ id: "rose-foam-1l", cantidad: 1 }] }))).status, 400);
  assert.equal((await fetch(`${base}/api/pedidos`, json("POST", { cliente: { ...cliente, entrega: "domicilio" }, items: [{ id: "rose-foam-1l", cantidad: 1 }] }))).status, 400);
});

test("fotos: solo imágenes, se sirven desde /fotos", async () => {
  const png = Buffer.from("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8ffff3f0005fe02fea7d6a8f80000000049454e44ae426082", "hex");
  const r = await admin("fotos", { method: "POST", headers: { "Content-Type": "image/png" }, body: png });
  assert.equal(r.status, 200);
  const { url } = await r.json();
  assert.match(url, /^\/fotos\/[a-f0-9]{16}\.png$/);
  const foto = await fetch(`${base}${url}`);
  assert.equal(foto.status, 200);
  assert.equal(foto.headers.get("content-type"), "image/png");
  assert.equal((await admin("fotos", { method: "POST", headers: { "Content-Type": "text/html" }, body: "<script>" })).status, 415);
  assert.equal((await fetch(`${base}/fotos/../tienda.json`)).status, 404);
  assert.equal((await fetch(`${base}/fotos/tienda.json`)).status, 404);
});

test("configuración del panel se refleja en la tienda", async () => {
  const c = await (await admin("config")).json();
  assert.equal((await admin("config", json("POST", { ...c, retiroDetalle: "Retiro en Maipú" }))).status, 200);
  const { config } = await (await fetch(`${base}/api/catalogo`)).json();
  assert.equal(config.entrega.retiro.detalle, "Retiro en Maipú");
});

test("cerrar sesión borra la cookie", async () => {
  const r = await admin("salir", json("POST", {}));
  assert.match(r.headers.get("set-cookie"), /Max-Age=0/);
});
