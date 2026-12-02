import { db } from "../config/firebase";

const productModifiers = db.collection("productModifiers");

export const listarModificadores = async () => {
  const snap = await productModifiers.get();
  return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
};

export const crearModificador = async (datos: object) => {
  const ref = await productModifiers.add(datos);
  return { id: ref.id, ...datos };
};

export const actualizarModificador = async (id: string, datos: object) => {
  await productModifiers.doc(id).update(datos);
};

export const eliminarModificador = async (id: string) => {
  await productModifiers.doc(id).delete();
};
