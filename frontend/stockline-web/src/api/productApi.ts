import apiClient from './apiClient';

// --- INTERFACES / TYPES ---
export interface ProductSearchCriteria {
  searchTerm?: string;
  productType?: string;
  outOfStockOnly?: boolean;
  onlySellable?: boolean
}

export interface ProductDto {
  reference: string;
  name: string;
  priceExclTax: number;
  priceInclTax: number;
  taxRate: number;
  currentStock: number;
  productType: string;
  expiryDate?: string;
  foodDestination?: string;
  condition?: string;
}

export interface JournalLogDto {
  referenceEan: string;
  productName: string;
  movementType: string;
  quantity: number;
  eventDate: string;
}

export interface CreateStockMovementDto {
  reference: string;
  quantity: number;
}

export interface CreateProductDto {
  reference: string;
  name: string;
  isFood: boolean;
  priceExclTax: number;
  expiryDate: Date;
  foodDestination: number;
  packagingCondition: number;
  initialQuantity: number;
}

// --- FONCTIONS API ---
export const productApi = {
  // 1. Récupérer les produits (Filtres + Page dynamique)
  getProducts: async (criteria: ProductSearchCriteria, page: number = 1): Promise<ProductDto[]> => {
    const response = await apiClient.get<ProductDto[]>('/products', {
      params: {
        ...criteria,
        page, // Transmis sous la forme ?page=X
      },
    });
    return response.data;
  },

  // 2. Récupérer le Journal de bord d'audit (Page + Type de mouvement optionnel)
  getJournalLog: async (page: number = 1, movementType?: string): Promise<JournalLogDto[]> => {
    const response = await apiClient.get<JournalLogDto[]>('/products/journal', {
      params: {
        page,
        movementType, // Transmis sous la forme ?movementType=X&page=Y
      },
    });
    return response.data;
  },

  // 3. Récupérer les mouvements d'un produit spécifique
  getProductMovements: async (reference: string, page: number = 1) => {
    const response = await apiClient.get(`/products/${reference}/movements`, {
      params: { page },
    });
    return response.data;
  },

  // 4. Supprimer un article
  deleteProduct: async (reference: string): Promise<any> => {
    const response = await apiClient.delete(`/products/${reference}`, {
    });
    return response;
  },

  // 5. Approvisionnement
  postSupplies: async (payload: CreateStockMovementDto[]) => {
    const response = await apiClient.post('/products/supply', payload);
    return response;
  },

  // 6. Inventaire
  postInventory: async (payload: CreateStockMovementDto[]) => {
    const response = await apiClient.post('/products/inventory', payload);
    return response;
  },

  // 7. Creation Produit
  createProduct: async (payload: CreateProductDto) => {
    const response = await apiClient.post('/products/', payload);
    return response;
  }
};
