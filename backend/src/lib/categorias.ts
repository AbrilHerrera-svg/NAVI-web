// Categorías reales de la colección menuItems en Firestore (verificadas en la base).
// Si se agrega una categoría nueva al menú, agréguela aquí también para que los
// modificadores puedan aplicarse a ella.
export const CATEGORIAS_MENU = [
  "Café Caliente",
  "Bebidas Frías",
  "Té con leche",
  "Té e Infusiones",
  "Panadería",
  "Desayunos",
  "Postres",
] as const;

export type CategoriaMenu = (typeof CATEGORIAS_MENU)[number];

// Categoría de la pantalla de pedidos (la que usa la app para filtros, extras
// editables y tiempo estimado). La decide el servidor a partir de la categoría
// real del menú; el cliente no la puede fijar.
export type CategoriaPedido = "Bebidas" | "Cocina" | "Postres";

const CATEGORIA_PEDIDO: Record<CategoriaMenu, CategoriaPedido> = {
  "Café Caliente": "Bebidas",
  "Bebidas Frías": "Bebidas",
  "Té con leche": "Bebidas",
  "Té e Infusiones": "Bebidas",
  Panadería: "Cocina",
  Desayunos: "Cocina",
  Postres: "Postres",
};

export const categoriaPedidoDe = (categoriaMenu: CategoriaMenu): CategoriaPedido => CATEGORIA_PEDIDO[categoriaMenu];
