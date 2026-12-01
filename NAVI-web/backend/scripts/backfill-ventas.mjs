// Completa los campos que necesita el módulo de Ventas en pedidos viejos:
//   - creadoEn: pedidos creados antes de guardar esta fecha. Se usa la fecha
//     en que Firestore creó el documento (doc.createTime).
//   - pagado: pedidos creados antes de guardar este campo. Se marca true si
//     tienen método de pago y ya salieron de "Nuevo" (el cobro del panel
//     pasa Nuevo -> En preparación junto con el método de pago).
//
// Por defecto NO escribe nada (dry-run). Para aplicar los cambios:
//   node scripts/backfill-ventas.mjs --apply
// Uso: desde backend/
import { readFileSync } from "fs";
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";

const aplicar = process.argv.includes("--apply");

const cuenta = JSON.parse(readFileSync("./serviceAccountKey.json", "utf-8"));
initializeApp({ credential: cert(cuenta) });
const db = getFirestore();

const snapshot = await db.collection("orders").get();

let revisados = 0;
let pendientes = 0;

for (const doc of snapshot.docs) {
  revisados++;
  const datos = doc.data();
  const cambios = {};

  if (!(datos.creadoEn instanceof Timestamp) && doc.createTime) {
    cambios.creadoEn = doc.createTime;
  }

  if (typeof datos.pagado !== "boolean") {
    cambios.pagado = Boolean(datos.paymentMethod) && Boolean(datos.status) && datos.status !== "Nuevo";
  }

  if (Object.keys(cambios).length === 0) continue;

  pendientes++;
  const resumen = Object.entries(cambios)
    .map(([campo, valor]) => `${campo}=${valor instanceof Timestamp ? valor.toDate().toISOString() : valor}`)
    .join(", ");
  console.log(`${aplicar ? "Actualizado" : "Pendiente"} orders/${doc.id} (${datos.orderNumber ?? "sin folio"}): ${resumen}`);

  if (aplicar) {
    await doc.ref.update(cambios);
  }
}

console.log(
  `\nRevisados: ${revisados}. ${aplicar ? "Actualizados" : "Por actualizar (dry-run, no se escribió nada)"}: ${pendientes}.`
);
if (!aplicar && pendientes > 0) {
  console.log("Para aplicar los cambios: node scripts/backfill-ventas.mjs --apply");
}
