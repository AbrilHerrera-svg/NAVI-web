// Siembra el catálogo de modificadores (extras por producto) en Firestore.
// Las categorías son las reales de menuItems (ver backend/src/lib/categorias.ts).
// Uso: node scripts/seedModifiers.js   (desde backend/, con serviceAccountKey.json presente)
import { readFileSync } from "fs";
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const cuenta = JSON.parse(readFileSync("./serviceAccountKey.json", "utf-8"));
initializeApp({ credential: cert(cuenta) });
const db = getFirestore();

const CAFE_CALIENTE = "Café Caliente";
const BEBIDAS_FRIAS = "Bebidas Frías";
const TE_CON_LECHE = "Té con leche";
const TE_INFUSIONES = "Té e Infusiones";
const PANADERIA = "Panadería";
const DESAYUNOS = "Desayunos";

const modificadores = [
  {
    id: "mod_leches",
    data: {
      name: "Tipo de leche",
      appliesToCategories: [CAFE_CALIENTE, BEBIDAS_FRIAS, TE_CON_LECHE],
      multipleSelection: false,
      required: false,
      active: true,
      options: [
        { id: "leche_entera", name: "Leche entera", price: 0, available: true },
        { id: "leche_deslactosada", name: "Leche deslactosada", price: 5, available: true },
        { id: "leche_almendra", name: "Leche de almendra", price: 12, available: true },
        { id: "leche_avena", name: "Leche de avena", price: 14, available: true },
        { id: "leche_soya", name: "Leche de soya", price: 10, available: true },
      ],
    },
  },
  {
    id: "mod_jarabes",
    data: {
      name: "Jarabes y endulzantes",
      appliesToCategories: [CAFE_CALIENTE, BEBIDAS_FRIAS, TE_CON_LECHE],
      multipleSelection: true,
      required: false,
      active: true,
      options: [
        { id: "jarabe_vainilla", name: "Jarabe de vainilla", price: 10, available: true },
        { id: "jarabe_caramelo", name: "Jarabe de caramelo", price: 10, available: true },
        { id: "jarabe_avellana", name: "Jarabe de avellana", price: 10, available: true },
        { id: "jarabe_crema_irlandesa", name: "Crema irlandesa", price: 12, available: true },
        { id: "sin_azucar_splenda", name: "Endulzante sin calorías", price: 0, available: true },
      ],
    },
  },
  {
    id: "mod_extras_bebidas",
    data: {
      name: "Extras para bebida",
      appliesToCategories: [CAFE_CALIENTE, BEBIDAS_FRIAS, TE_CON_LECHE, TE_INFUSIONES],
      multipleSelection: true,
      required: false,
      active: true,
      options: [
        { id: "shot_espresso", name: "Shot extra de espresso", price: 15, available: true },
        { id: "crema_batida", name: "Crema batida", price: 10, available: true },
        { id: "tapioca_boba", name: "Perlas de tapioca", price: 18, available: true },
        { id: "chispas_chocolate", name: "Chispas de chocolate", price: 8, available: true },
        { id: "chamoy_tajin", name: "Chamoy y Tajín", price: 8, available: true },
      ],
    },
  },
  {
    id: "mod_extras_alimentos",
    data: {
      name: "Extras para alimentos",
      appliesToCategories: [PANADERIA, DESAYUNOS],
      multipleSelection: true,
      required: false,
      active: true,
      options: [
        { id: "extra_queso", name: "Queso extra", price: 12, available: true },
        { id: "extra_aguacate", name: "Aguacate", price: 15, available: true },
        { id: "extra_tocino", name: "Tocino crujiente", price: 18, available: true },
        { id: "extra_mermelada", name: "Mermelada de fresa", price: 8, available: true },
        { id: "extra_nutella", name: "Untable de avellana (Nutella)", price: 14, available: true },
      ],
    },
  },
];

async function cargarModificadores() {
  const batch = db.batch();
  for (const mod of modificadores) {
    batch.set(db.collection("productModifiers").doc(mod.id), mod.data);
  }
  await batch.commit();
  for (const mod of modificadores) {
    console.log(`✓ ${mod.id}`);
  }
  console.log(`\n✓ productModifiers: ${modificadores.length} docs\nListo.`);
}

cargarModificadores();
