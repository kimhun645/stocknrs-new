import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { apiClient, type Product as DBProduct, type Category as DBCategory, type Supplier as DBSupplier, type Movement as DBMovement } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

// Updated types to match database structure
interface Product extends DBProduct {
  category_name?: string;
  supplier_name?: string;
}

interface StockMovement extends DBMovement {
  product_name?: string;
  product_sku?: string;
}

interface Category extends DBCategory {}

interface Supplier extends DBSupplier {}

interface StockStats {
  totalProducts: number;
  totalValue: number;
  lowStockItems: number;
  outOfStockItems: number;
  recentMovements: number;
}

interface StockFilter {
  category?: string;
  supplier?: string;
  stockLevel?: 'high' | 'medium' | 'low' | 'out';
  searchTerm?: string;
}

interface StockState {
  products: Product[];
  movements: StockMovement[];
  categories: Category[];
  suppliers: Supplier[];
  stats: StockStats;
  filter: StockFilter;
  loading: boolean;
}

type StockAction =
  | { type: 'SET_PRODUCTS'; payload: Product[] }
  | { type: 'SET_MOVEMENTS'; payload: StockMovement[] }
  | { type: 'SET_CATEGORIES'; payload: Category[] }
  | { type: 'SET_SUPPLIERS'; payload: Supplier[] }
  | { type: 'ADD_PRODUCT'; payload: Product }
  | { type: 'UPDATE_PRODUCT'; payload: Product }
  | { type: 'DELETE_PRODUCT'; payload: string }
  | { type: 'ADD_MOVEMENT'; payload: StockMovement }
  | { type: 'ADD_CATEGORY'; payload: Category }
  | { type: 'ADD_SUPPLIER'; payload: Supplier }
  | { type: 'SET_FILTER'; payload: StockFilter }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'CALCULATE_STATS' };

const initialState: StockState = {
  products: [],
  movements: [],
  categories: [],
  suppliers: [],
  stats: {
    totalProducts: 0,
    totalValue: 0,
    lowStockItems: 0,
    outOfStockItems: 0,
    recentMovements: 0,
  },
  filter: {},
  loading: true,
};

function calculateStats(products: Product[], movements: StockMovement[]): StockStats {
  const totalProducts = products.length;
  const totalValue = products.reduce((sum, product) => sum + (product.current_stock * product.unit_price), 0);
  const lowStockItems = products.filter(p => p.current_stock <= p.min_stock && p.current_stock > 0).length;
  const outOfStockItems = products.filter(p => p.current_stock === 0).length;
  const recentMovements = movements.filter(m => {
    const movementDate = new Date(m.created_at);
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    return movementDate >= oneWeekAgo;
  }).length;

  return {
    totalProducts,
    totalValue,
    lowStockItems,
    outOfStockItems,
    recentMovements,
  };
}

function stockReducer(state: StockState, action: StockAction): StockState {
  switch (action.type) {
    case 'SET_PRODUCTS':
      return {
        ...state,
        products: action.payload,
      };
    case 'SET_MOVEMENTS':
      return {
        ...state,
        movements: action.payload,
      };
    case 'SET_CATEGORIES':
      return {
        ...state,
        categories: action.payload,
      };
    case 'SET_SUPPLIERS':
      return {
        ...state,
        suppliers: action.payload,
      };
    case 'ADD_PRODUCT':
      return {
        ...state,
        products: [...state.products, action.payload],
      };
    case 'UPDATE_PRODUCT':
      return {
        ...state,
        products: state.products.map(p => p.id === action.payload.id ? action.payload : p),
      };
    case 'DELETE_PRODUCT':
      return {
        ...state,
        products: state.products.filter(p => p.id !== action.payload),
      };
    case 'ADD_MOVEMENT':
      return {
        ...state,
        movements: [action.payload, ...state.movements],
      };
    case 'ADD_CATEGORY':
      return {
        ...state,
        categories: [...state.categories, action.payload],
      };
    case 'ADD_SUPPLIER':
      return {
        ...state,
        suppliers: [...state.suppliers, action.payload],
      };
    case 'SET_FILTER':
      return {
        ...state,
        filter: action.payload,
      };
    case 'SET_LOADING':
      return {
        ...state,
        loading: action.payload,
      };
    case 'CALCULATE_STATS':
      return {
        ...state,
        stats: calculateStats(state.products, state.movements),
      };
    default:
      return state;
  }
}

interface StockContextValue extends StockState {
  addProduct: (product: Omit<Product, 'id' | 'created_at' | 'updated_at'>) => Promise<void>;
  updateProduct: (product: Product) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  addStockMovement: (movement: Omit<StockMovement, 'id' | 'created_at'>) => Promise<void>;
  addCategory: (category: Omit<Category, 'id' | 'created_at'>) => Promise<void>;
  addSupplier: (supplier: Omit<Supplier, 'id' | 'created_at'>) => Promise<void>;
  setFilter: (filter: StockFilter) => void;
  getFilteredProducts: () => Product[];
  getStockLevel: (product: Product) => 'high' | 'medium' | 'low' | 'out';
  refreshData: () => Promise<void>;
}

const StockContext = createContext<StockContextValue | undefined>(undefined);

export function StockProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(stockReducer, initialState);
  const { toast } = useToast();

  // Fetch all data from API
  const fetchAllData = async () => {
    dispatch({ type: 'SET_LOADING', payload: true });
    
    try {
      // Fetch products, movements, categories, and suppliers in parallel
      const [products, movements, categories, suppliers] = await Promise.all([
        apiClient.getProducts(),
        apiClient.getMovements(),
        apiClient.getCategories(),
        apiClient.getSuppliers()
      ]);

      // Update state
      dispatch({ type: 'SET_PRODUCTS', payload: products });
      dispatch({ type: 'SET_MOVEMENTS', payload: movements });
      dispatch({ type: 'SET_CATEGORIES', payload: categories });
      dispatch({ type: 'SET_SUPPLIERS', payload: suppliers });
      dispatch({ type: 'CALCULATE_STATS' });

    } catch (error) {
      console.error('Error fetching data:', error);
      toast({
        title: "เกิดข้อผิดพลาด",
        description: "ไม่สามารถดึงข้อมูลจากฐานข้อมูลได้",
        variant: "destructive",
      });
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  // Initialize data on mount
  useEffect(() => {
    fetchAllData();
  }, []);

  // Recalculate stats when products or movements change
  useEffect(() => {
    dispatch({ type: 'CALCULATE_STATS' });
  }, [state.products, state.movements]);

  const addProduct = async (productData: Omit<Product, 'id' | 'created_at' | 'updated_at'>) => {
    try {
      const newProduct = await apiClient.createProduct(productData);

      dispatch({ type: 'ADD_PRODUCT', payload: newProduct });
      dispatch({ type: 'CALCULATE_STATS' });

      toast({
        title: "เพิ่มสินค้าสำเร็จ",
        description: `เพิ่มสินค้า ${newProduct.name} แล้ว`,
      });
    } catch (error) {
      console.error('Error adding product:', error);
      toast({
        title: "เกิดข้อผิดพลาด",
        description: "ไม่สามารถเพิ่มสินค้าได้",
        variant: "destructive",
      });
    }
  };

  const updateProduct = async (product: Product) => {
    try {
      const updatedProduct = await apiClient.updateProduct(product.id, product);

      dispatch({ type: 'UPDATE_PRODUCT', payload: updatedProduct });
      dispatch({ type: 'CALCULATE_STATS' });

      toast({
        title: "แก้ไขสินค้าสำเร็จ",
        description: `แก้ไขสินค้า ${updatedProduct.name} แล้ว`,
      });
    } catch (error) {
      console.error('Error updating product:', error);
      toast({
        title: "เกิดข้อผิดพลาด",
        description: "ไม่สามารถแก้ไขสินค้าได้",
        variant: "destructive",
      });
    }
  };

  const deleteProduct = async (id: string) => {
    try {
      await apiClient.deleteProduct(id);

      dispatch({ type: 'DELETE_PRODUCT', payload: id });
      dispatch({ type: 'CALCULATE_STATS' });

      toast({
        title: "ลบสินค้าสำเร็จ",
        description: "ลบสินค้าแล้ว",
      });
    } catch (error) {
      console.error('Error deleting product:', error);
      toast({
        title: "เกิดข้อผิดพลาด",
        description: "ไม่สามารถลบสินค้าได้",
        variant: "destructive",
      });
    }
  };

  const addStockMovement = async (movementData: Omit<StockMovement, 'id' | 'created_at'>) => {
    try {
      const newMovement = await apiClient.createMovement(movementData);

      dispatch({ type: 'ADD_MOVEMENT', payload: newMovement });
      dispatch({ type: 'CALCULATE_STATS' });

      toast({
        title: "บันทึกการเคลื่อนไหวสำเร็จ",
        description: `บันทึกการ${movementData.type === 'in' ? 'รับเข้า' : 'เบิกออก'}สินค้าแล้ว`,
      });
    } catch (error) {
      console.error('Error adding movement:', error);
      toast({
        title: "เกิดข้อผิดพลาด",
        description: "ไม่สามารถบันทึกการเคลื่อนไหวได้",
        variant: "destructive",
      });
    }
  };

  const addCategory = async (categoryData: Omit<Category, 'id' | 'created_at' | 'updated_at'>) => {
    try {
      const newCategory = await apiClient.createCategory(categoryData);

      dispatch({ type: 'ADD_CATEGORY', payload: newCategory });

      toast({
        title: "เพิ่มหมวดหมู่สำเร็จ",
        description: `เพิ่มหมวดหมู่ ${newCategory.name} แล้ว`,
      });
    } catch (error) {
      console.error('Error adding category:', error);
      toast({
        title: "เกิดข้อผิดพลาด",
        description: "ไม่สามารถเพิ่มหมวดหมู่ได้",
        variant: "destructive",
      });
    }
  };

  const addSupplier = async (supplierData: Omit<Supplier, 'id' | 'created_at' | 'updated_at'>) => {
    try {
      const newSupplier = await apiClient.createSupplier(supplierData);

      dispatch({ type: 'ADD_SUPPLIER', payload: newSupplier });

      toast({
        title: "เพิ่มผู้จัดหาสำเร็จ",
        description: `เพิ่มผู้จัดหา ${newSupplier.name} แล้ว`,
      });
    } catch (error) {
      console.error('Error adding supplier:', error);
      toast({
        title: "เกิดข้อผิดพลาด",
        description: "ไม่สามารถเพิ่มผู้จัดหาได้",
        variant: "destructive",
      });
    }
  };

  const setFilter = (filter: StockFilter) => {
    dispatch({ type: 'SET_FILTER', payload: filter });
  };

  const getStockLevel = (product: Product): 'high' | 'medium' | 'low' | 'out' => {
    if (product.current_stock === 0) return 'out';
    if (product.current_stock <= product.min_stock) return 'low';
    if (product.current_stock <= product.min_stock * 2) return 'medium';
    return 'high';
  };

  const getFilteredProducts = () => {
    let filtered = [...state.products];

    if (state.filter.searchTerm) {
      const searchLower = state.filter.searchTerm.toLowerCase();
      filtered = filtered.filter(product =>
        product.name.toLowerCase().includes(searchLower) ||
        product.sku.toLowerCase().includes(searchLower) ||
        product.description?.toLowerCase().includes(searchLower)
      );
    }

    if (state.filter.category) {
      filtered = filtered.filter(product => product.category_id === state.filter.category);
    }

    if (state.filter.supplier) {
      filtered = filtered.filter(product => product.supplier_id === state.filter.supplier);
    }

    if (state.filter.stockLevel) {
      filtered = filtered.filter(product => getStockLevel(product) === state.filter.stockLevel);
    }

    return filtered;
  };

  const refreshData = async () => {
    await fetchAllData();
  };

  return (
    <StockContext.Provider
      value={{
        ...state,
        addProduct,
        updateProduct,
        deleteProduct,
        addStockMovement,
        addCategory,
        addSupplier,
        setFilter,
        getFilteredProducts,
        getStockLevel,
        refreshData,
      }}
    >
      {children}
    </StockContext.Provider>
  );
}

export function useStock() {
  const context = useContext(StockContext);
  if (context === undefined) {
    throw new Error('useStock must be used within a StockProvider');
  }
  return context;
}