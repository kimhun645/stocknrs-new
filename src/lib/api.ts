// API client for stock management system  
const API_BASE = window.location.hostname.includes('.replit.dev') 
  ? `https://${window.location.hostname.replace('-00-', '-3001-00-')}` // Replit port routing for API
  : `http://${window.location.hostname}:3001`; // Local development

export class ApiClient {
  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${API_BASE}/api${endpoint}`;
    
    try {
      console.log('Making request to:', url);
      console.log('API_BASE is:', API_BASE);
      console.log('Current hostname:', window.location.hostname);
      const response = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
        ...options,
      });

      console.log('Response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Error response:', errorText);
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      console.log('Response data:', data);
      return data;
    } catch (error) {
      console.error('Request failed:', error);
      throw error;
    }
  }

  // Categories
  async getCategories() {
    return this.request<Category[]>('/categories');
  }

  async createCategory(category: Omit<Category, 'id' | 'created_at' | 'updated_at'>) {
    return this.request<Category>('/categories', {
      method: 'POST',
      body: JSON.stringify(category),
    });
  }

  // Suppliers
  async getSuppliers() {
    return this.request<Supplier[]>('/suppliers');
  }

  async createSupplier(supplier: Omit<Supplier, 'id' | 'created_at' | 'updated_at'>) {
    return this.request<Supplier>('/suppliers', {
      method: 'POST',
      body: JSON.stringify({
        name: supplier.name,
        email: supplier.email,
        phone: supplier.phone,
        address: supplier.address,
        contactPerson: supplier.contact_person,
      }),
    });
  }

  // Products
  async getProducts() {
    return this.request<Product[]>('/products');
  }

  async createProduct(product: Omit<Product, 'id' | 'created_at' | 'updated_at'>) {
    return this.request<Product>('/products', {
      method: 'POST',
      body: JSON.stringify(product),
    });
  }

  async updateProduct(id: string, product: Partial<Product>) {
    return this.request<Product>(`/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(product),
    });
  }

  async deleteProduct(id: string) {
    return this.request<{ success: boolean }>(`/products/${id}`, {
      method: 'DELETE',
    });
  }

  // Movements
  async getMovements() {
    return this.request<Movement[]>('/movements');
  }

  async createMovement(movement: Omit<Movement, 'id' | 'created_at'>) {
    return this.request<Movement>('/movements', {
      method: 'POST',
      body: JSON.stringify(movement),
    });
  }

  // Budget requests
  async getBudgetRequests() {
    return this.request<BudgetRequest[]>('/budget-requests');
  }

  async createBudgetRequest(request: Omit<BudgetRequest, 'id' | 'created_at' | 'updated_at' | 'status'>) {
    return this.request<BudgetRequest>('/budget-requests', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  // Approvals
  async createApproval(approval: Omit<Approval, 'id' | 'created_at'>) {
    return this.request<Approval>('/approvals', {
      method: 'POST',
      body: JSON.stringify(approval),
    });
  }

  // Account codes
  async getAccountCodes() {
    return this.request<AccountCode[]>('/account-codes');
  }

  // Statistics
  async getStats() {
    return this.request<StockStats>('/stats');
  }
}

// Types that match the database schema
export type Category = {
  id: string;
  name: string;
  description?: string;
  created_at?: string;
  updated_at?: string;
};

export type Supplier = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  contact_person?: string;
  created_at?: string;
  updated_at?: string;
};

export type Product = {
  id: string;
  name: string;
  sku: string;
  description?: string;
  category_id: string;
  supplier_id: string;
  unit_price: number;
  current_stock: number;
  min_stock: number;
  max_stock?: number;
  unit?: string;
  location?: string;
  barcode?: string;
  created_at?: string;
  updated_at?: string;
  category_name?: string;
  supplier_name?: string;
};

export type Movement = {
  id: string;
  product_id: string;
  type: 'in' | 'out';
  quantity: number;
  reason?: string;
  reference?: string;
  notes?: string;
  created_by?: string;
  created_at?: string;
  product_name?: string;
  product_sku?: string;
};

export type BudgetRequest = {
  id: number;
  request_no: string;
  requester: string;
  request_date: string;
  account_code: string;
  account_name?: string;
  amount: number;
  note?: string;
  material_list: Array<{
    item: string;
    quantity: string;
  }>;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  created_at?: string;
  updated_at?: string;
};

export type Approval = {
  id: string;
  request_id: number;
  decision: 'APPROVED' | 'REJECTED';
  remark?: string;
  approver_name: string;
  created_at?: string;
};

export type AccountCode = {
  id: number;
  code: string;
  name: string;
  created_at?: string;
};

export type StockStats = {
  totalProducts: number;
  totalValue: number;
  lowStockItems: number;
  outOfStockItems: number;
  recentMovements: number;
};

// Export singleton instance
export const apiClient = new ApiClient();