import { Timestamp } from "firebase-admin/firestore";
import { db } from "../config/firebase";
import { siguienteFolio } from "./counterModel";
import { inicioDelDia } from "../utils/fechas";

const orders = db.collection("orders");

// Solo los pedidos creados hoy: cada día el panel empieza en blanco.
// Los pedidos de días anteriores siguen en la base (Ventas los usa), solo no se listan.
export const listarPedidos = async () => {
  const snap = await orders.where("creadoEn", ">=", Timestamp.fromDate(inicioDelDia())).get();
  return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
};

export const buscarPedido = async (id: string) => {
  const snap = await orders.doc(id).get();
  return snap.exists ? { id: snap.id, ...snap.data() } : null;
};

export const crearPedido = async (datos: object, customerUid?: string) => {
  const orderNumber = await siguienteFolio("orders", "#");
  // "creadoEn" es la fecha que usa Ventas para filtrar por periodo.
  // "pagado" solo es true si el mostrador cobró el pedido al crearlo; un
  // pedido de la app se marca pagado cuando el staff lo cobra (ver putPedido).
  const { origin, paymentMethod } = datos as { origin?: string; paymentMethod?: string };
  const pagado = origin === "Mostrador" && Boolean(paymentMethod);
  const base = { ...datos, orderNumber, status: "Nuevo", creadoEn: Timestamp.now(), pagado };
  const documento = customerUid ? { ...base, customerUid } : base;
  const ref = await orders.add(documento);
  return { id: ref.id, ...documento };
};

// Pedidos de un cliente de la app (filtrados por su uid de Firebase Auth,
// nunca por lo que mande el cliente en la URL/body).
export const listarPedidosPorCliente = async (customerUid: string) => {
  const snap = await orders.where("customerUid", "==", customerUid).get();
  return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
};

export const actualizarPedido = async (id: string, datos: object) => {
  await orders.doc(id).update(datos);
};

export const eliminarPedido = async (id: string) => {
  await orders.doc(id).delete();
};
