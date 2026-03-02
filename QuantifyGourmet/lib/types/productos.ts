export type CategoriaProducto = 
  | "SEGUNDOS"
  | "SOPAS"
  | "LICORES"
  | "REFRESCOS"
  | "COMBOS"
  | "POLLOS"
  | "PARRILLAS"
  | "CHAUFAS"
  | "GASEOSAS"
  | "MATES";

export type TipoProducto = "ELABORADO" | "BEBIDA" | "COMBO";

export type ProductoResponse = {
  id: string;
  nombre: string;
  descripcion?: string | null;
  codigo?: string | null;
  sedeCocinaId?: string | null;
  sedeCocinaNombre?: string | null;
  categoria: CategoriaProducto | string;
  tipo: TipoProducto | string;
  precioVenta: number | null;
  imagenUrl?: string | null;
  activo: boolean;
  createdAt?: string | null;
};

export type CreateProductoRequest = {
  nombre: string;
  descripcion?: string;
  codigo?: string;
  sedeCocinaId?: string;
  categoria: CategoriaProducto | string;
  tipo: TipoProducto | string;
  precioVenta: number;
  imagenUrl?: string;
};

export type UpdateProductoRequest = Partial<CreateProductoRequest>;
