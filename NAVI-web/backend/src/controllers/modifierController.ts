import type { Request, Response } from "express";
import {
  listarModificadores,
  crearModificador,
  actualizarModificador,
  eliminarModificador,
} from "../models/modifierModel";

export const getModificadores = async (_req: Request, res: Response) => {
  try {
    res.json(await listarModificadores());
  } catch (error) {
    console.log(error);
    res.status(500).json({ mensaje: "Error en el servidor" });
  }
};

export const postModificador = async (req: Request, res: Response) => {
  try {
    const modificador = await crearModificador(req.body);
    res.status(201).json(modificador);
  } catch (error) {
    console.log(error);
    res.status(500).json({ mensaje: "Error en el servidor" });
  }
};

export const putModificador = async (req: Request, res: Response) => {
  try {
    await actualizarModificador(req.params.id, req.body);
    res.json({ ok: true });
  } catch (error) {
    console.log(error);
    res.status(500).json({ mensaje: "Error en el servidor" });
  }
};

export const deleteModificador = async (req: Request, res: Response) => {
  try {
    await eliminarModificador(req.params.id);
    res.json({ ok: true });
  } catch (error) {
    console.log(error);
    res.status(500).json({ mensaje: "Error en el servidor" });
  }
};
