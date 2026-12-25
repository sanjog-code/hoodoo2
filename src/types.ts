export type ProductCategory = 'hoodie' | 'tee' | 'kicks' | 'accessory' | 'all';

export interface Swatch {
  name: string;
  color: string;
  image?: string;
  backImage?: string;
  cutout?: boolean;
}

export interface Product {
  id: string;
  lot: string;
  name: string;
  subtitle?: string;
  weightStamp?: string;
  dimensionsCm: string;
  quote?: string;
  price: number;
  originalPrice?: number;
  category: ProductCategory;
  image: string;
  backImage?: string;
  cutout?: boolean;
  thumbnails?: string[];
  swatches?: Swatch[];
  description: string;
  fabricSpecs: string[];
  sizes: string[];
  inStock: boolean;
  featured?: boolean;
  edition?: string;
  model3d?: string;
}

export interface CartItem {
  product: Product;
  selectedSize: string;
  selectedColor: string;
  quantity: number;
}
