export type MenuTab = 'lista' | 'tarjetas' | 'extras';

// Categorías reales de menuItems (ver backend/src/lib/categorias.ts).
export const MENU_CATEGORIES = [
  'Café Caliente',
  'Bebidas Frías',
  'Té con leche',
  'Té e Infusiones',
  'Panadería',
  'Desayunos',
  'Postres',
] as const;

export const WEEK_DAYS = [
  { label: 'Lun', value: 1 },
  { label: 'Mar', value: 2 },
  { label: 'Mié', value: 3 },
  { label: 'Jue', value: 4 },
  { label: 'Vie', value: 5 },
  { label: 'Sáb', value: 6 },
  { label: 'Dom', value: 0 },
] as const;

// Una opción dentro de un grupo de modificadores (ej. "Leche de almendra" +$12).
export interface ModifierOption {
  id: string;
  name: string;
  price: number;
  available: boolean;
}

// Grupo de modificadores que /api/menu devuelve ya filtrado a la categoría del producto.
export interface ModifierGroup {
  id: string;
  name: string;
  appliesToCategories: string[];
  multipleSelection: boolean;
  required: boolean;
  active: boolean;
  options: ModifierOption[];
}

export interface MenuItem {
  id: string;
  name: string;
  category: string;
  priceMed?: number;
  priceGde?: number;
  priceSingle?: number;
  prepTime: string;
  available: boolean;
  status: 'Activo' | 'Inactivo' | 'Archivado';
  // Solo se puede ordenar viernes, sábado o domingo (ej. pastas y Boneless). Fuera de
  // esos días no se considera disponible aunque `available` sea true.
  weekendOnly?: boolean;
  // Grupos de modificadores activos para la categoría del producto (viene de /api/menu).
  modifiers?: ModifierGroup[];
}

// Días en los que un producto "solo fin de semana" puede ordenarse: viernes(5), sábado(6), domingo(0).
const WEEKEND_DAYS = [0, 5, 6];

// available=false o archivado siempre gana; weekendOnly además exige que hoy sea Vie-Dom.
export const isMenuItemOrderableToday = (item: MenuItem, today: Date = new Date()): boolean => {
  if (!item.available || item.status === 'Archivado') return false;
  if (item.weekendOnly && !WEEKEND_DAYS.includes(today.getDay())) return false;
  return true;
};

// Lo que se manda en PUT /api/menu/:id (actualización parcial, al menos un campo).
export interface UpdateMenuItemPayload {
  available?: boolean;
  status?: MenuItem['status'];
}

// Lo que se manda en POST /api/menu para dar de alta un producto nuevo.
export interface CreateMenuItemPayload {
  name: string;
  category: string;
  priceMed?: number;
  priceGde?: number;
  priceSingle?: number;
  prepTime: string;
  available: boolean;
  status: MenuItem['status'];
  weekendOnly?: boolean;
}
