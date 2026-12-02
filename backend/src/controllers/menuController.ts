import type { Request, Response } from "express";
import {
  listarMenu,
  crearProducto,
  actualizarProducto,
  eliminarProducto,
} from "../models/menuModel";
import { listarModificadores } from "../models/modifierModel";

// Cada producto trae los grupos de modificadores activos que aplican a su categoría
// (campo `modifiers`), para que la web los lea del mismo /api/menu.
export const getMenu = async (_req: Request, res: Response) => {
  try {
    const [productos, modificadores] = await Promise.all([listarMenu(), listarModificadores()]);
    const activos = modificadores.filter((mod: any) => mod.active === true);

    res.json(
      productos.map((producto: any) => ({
        ...producto,
        modifiers: activos.filter(
          (mod: any) => Array.isArray(mod.appliesToCategories) && mod.appliesToCategories.includes(producto.category)
        ),
      }))
    );
  } catch (error) {
    console.log(error);
    res.status(500).json({ mensaje: "Error en el servidor" });
  }
};

export const postProducto = async (req: Request, res: Response) => {
  try {
    const producto = await crearProducto(req.body);
    res.status(201).json(producto);
  } catch (error) {
    console.log(error);
    res.status(500).json({ mensaje: "Error en el servidor" });
  }
};

export const putProducto = async (req: Request, res: Response) => {
  try {
    await actualizarProducto(req.params.id, req.body);
    res.json({ ok: true });
  } catch (error) {
    console.log(error);
    res.status(500).json({ mensaje: "Error en el servidor" });
  }
};

export const deleteProducto = async (req: Request, res: Response) => {
  try {
    await eliminarProducto(req.params.id);
    res.json({ ok: true });
  } catch (error) {
    console.log(error);
    res.status(500).json({ mensaje: "Error en el servidor" });
  }
};
