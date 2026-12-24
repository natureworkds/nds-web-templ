export type ProductKind = 'admin' | 'screen' | 'hybrid';

export function parseProductKind(value: unknown): ProductKind {
  if (value === undefined || value === '') return 'hybrid';
  if (value === 'admin' || value === 'screen' || value === 'hybrid') return value;
  throw new Error('VITE_NDS_PRODUCT_KIND must be admin, screen or hybrid');
}

export const productKind = parseProductKind(import.meta.env?.VITE_NDS_PRODUCT_KIND);
export const supportsAdmin = productKind !== 'screen';
export const supportsScreen = productKind !== 'admin';
