import express from 'express';
import cors from 'cors';
import { db } from './db';
import { categories, suppliers, products, movements, budgetRequests, approvals, accountCodes } from '../shared/schema';
import { eq, desc, sql, like } from 'drizzle-orm';

const app = express();
const port = parseInt(process.env.PORT || '5000', 10);

// Serve static files in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static('dist'));
}

app.use(cors({
  origin: function(origin, callback) {
    // Allow requests from Replit domains and local development
    if (!origin || 
        origin.includes('.replit.dev') ||
        origin.includes('localhost') ||
        origin.includes('127.0.0.1') ||
        origin.includes('172.31.112.66')) {
      callback(null, true);
    } else {
      callback(null, true); // Allow all origins for development
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Stock management API is running' });
});

// Categories endpoints
app.get('/api/categories', async (req, res) => {
  try {
    const result = await db.select().from(categories);
    res.json(result);
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

app.post('/api/categories', async (req, res) => {
  try {
    const { name, description } = req.body;
    const result = await db.insert(categories).values({
      name,
      description
    }).returning();
    res.json(result[0]);
  } catch (error) {
    console.error('Error creating category:', error);
    res.status(500).json({ error: 'Failed to create category' });
  }
});

// Suppliers endpoints
app.get('/api/suppliers', async (req, res) => {
  try {
    const result = await db.select().from(suppliers);
    res.json(result);
  } catch (error) {
    console.error('Error fetching suppliers:', error);
    res.status(500).json({ error: 'Failed to fetch suppliers' });
  }
});

app.post('/api/suppliers', async (req, res) => {
  try {
    const { name, email, phone, address, contactPerson } = req.body;
    const result = await db.insert(suppliers).values({
      name,
      email,
      phone,
      address,
      contactPerson
    }).returning();
    res.json(result[0]);
  } catch (error) {
    console.error('Error creating supplier:', error);
    res.status(500).json({ error: 'Failed to create supplier' });
  }
});

// Products endpoints
app.get('/api/products', async (req, res) => {
  try {
    const result = await db.select({
      id: products.id,
      name: products.name,
      sku: products.sku,
      description: products.description,
      category_id: products.categoryId,
      supplier_id: products.supplierId,
      unit_price: products.unitPrice,
      current_stock: products.currentStock,
      min_stock: products.minStock,
      max_stock: products.maxStock,
      unit: products.unit,
      location: products.location,
      barcode: products.barcode,
      created_at: products.createdAt,
      updated_at: products.updatedAt,
      category_name: categories.name,
      supplier_name: suppliers.name
    })
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .leftJoin(suppliers, eq(products.supplierId, suppliers.id));
    
    res.json(result);
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

app.post('/api/products', async (req, res) => {
  try {
    const { name, sku, description, category_id, supplier_id, unit_price, current_stock, min_stock, max_stock, unit, location, barcode } = req.body;
    const result = await db.insert(products).values({
      name,
      sku,
      description,
      categoryId: category_id,
      supplierId: supplier_id,
      unitPrice: unit_price.toString(),
      currentStock: current_stock,
      minStock: min_stock,
      maxStock: max_stock,
      unit,
      location,
      barcode
    }).returning();
    res.json(result[0]);
  } catch (error) {
    console.error('Error creating product:', error);
    res.status(500).json({ error: 'Failed to create product' });
  }
});

app.put('/api/products/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, sku, description, category_id, supplier_id, unit_price, current_stock, min_stock, max_stock, unit, location, barcode } = req.body;
    const result = await db.update(products)
      .set({
        name,
        sku,
        description,
        categoryId: category_id,
        supplierId: supplier_id,
        unitPrice: unit_price?.toString(),
        currentStock: current_stock,
        minStock: min_stock,
        maxStock: max_stock,
        unit,
        location,
        barcode,
        updatedAt: new Date()
      })
      .where(eq(products.id, id))
      .returning();
    res.json(result[0]);
  } catch (error) {
    console.error('Error updating product:', error);
    res.status(500).json({ error: 'Failed to update product' });
  }
});

app.delete('/api/products/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await db.delete(products).where(eq(products.id, id));
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting product:', error);
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

// Movements endpoints
app.get('/api/movements', async (req, res) => {
  try {
    const result = await db.select({
      id: movements.id,
      product_id: movements.productId,
      type: movements.type,
      quantity: movements.quantity,
      reason: movements.reason,
      reference: movements.reference,
      notes: movements.notes,
      created_by: movements.createdBy,
      created_at: movements.createdAt,
      product_name: products.name,
      product_sku: products.sku
    })
    .from(movements)
    .leftJoin(products, eq(movements.productId, products.id))
    .orderBy(desc(movements.createdAt));
    
    res.json(result);
  } catch (error) {
    console.error('Error fetching movements:', error);
    res.status(500).json({ error: 'Failed to fetch movements' });
  }
});

app.post('/api/movements', async (req, res) => {
  try {
    const { product_id, type, quantity, reason, reference, notes, created_by } = req.body;
    
    // Insert movement
    const result = await db.insert(movements).values({
      productId: product_id,
      type,
      quantity,
      reason,
      reference,
      notes,
      createdBy: created_by
    }).returning();

    // Update product stock
    const stockChange = type === 'in' ? quantity : -quantity;
    await db.update(products)
      .set({
        currentStock: sql`GREATEST(0, ${products.currentStock} + ${stockChange})`,
        updatedAt: new Date()
      })
      .where(eq(products.id, product_id));

    res.json(result[0]);
  } catch (error) {
    console.error('Error creating movement:', error);
    res.status(500).json({ error: 'Failed to create movement' });
  }
});

// Budget requests endpoints
app.get('/api/budget-requests', async (req, res) => {
  try {
    const result = await db.select().from(budgetRequests).orderBy(desc(budgetRequests.createdAt));
    res.json(result);
  } catch (error) {
    console.error('Error fetching budget requests:', error);
    res.status(500).json({ error: 'Failed to fetch budget requests' });
  }
});

app.post('/api/budget-requests', async (req, res) => {
  try {
    const { request_no, requester, request_date, account_code, account_name, amount, note, material_list } = req.body;
    const result = await db.insert(budgetRequests).values({
      requestNo: request_no,
      requester,
      requestDate: request_date,
      accountCode: account_code,
      accountName: account_name,
      amount: amount.toString(),
      note,
      materialList: material_list
    }).returning();
    res.json(result[0]);
  } catch (error) {
    console.error('Error creating budget request:', error);
    res.status(500).json({ error: 'Failed to create budget request' });
  }
});

// Approvals endpoints
app.post('/api/approvals', async (req, res) => {
  try {
    const { request_id, decision, remark, approver_name } = req.body;
    
    // Insert approval
    const result = await db.insert(approvals).values({
      requestId: request_id,
      decision,
      remark,
      approverName: approver_name
    }).returning();

    // Update budget request status
    await db.update(budgetRequests)
      .set({ status: decision })
      .where(eq(budgetRequests.id, request_id));

    res.json(result[0]);
  } catch (error) {
    console.error('Error creating approval:', error);
    res.status(500).json({ error: 'Failed to create approval' });
  }
});

// Account codes endpoints
app.get('/api/account-codes', async (req, res) => {
  try {
    const result = await db.select().from(accountCodes);
    res.json(result);
  } catch (error) {
    console.error('Error fetching account codes:', error);
    res.status(500).json({ error: 'Failed to fetch account codes' });
  }
});

// Statistics endpoint
app.get('/api/stats', async (req, res) => {
  try {
    const totalProducts = await db.select({ count: sql<number>`count(*)` }).from(products);
    const totalValue = await db.select({ 
      value: sql<number>`coalesce(sum(${products.currentStock} * ${products.unitPrice}), 0)` 
    }).from(products);
    const lowStockItems = await db.select({ count: sql<number>`count(*)` })
      .from(products)
      .where(sql`${products.currentStock} <= ${products.minStock} AND ${products.currentStock} > 0`);
    const outOfStockItems = await db.select({ count: sql<number>`count(*)` })
      .from(products)
      .where(eq(products.currentStock, 0));
    const recentMovements = await db.select({ count: sql<number>`count(*)` })
      .from(movements)
      .where(sql`${movements.createdAt} >= NOW() - INTERVAL '7 days'`);

    res.json({
      totalProducts: totalProducts[0].count,
      totalValue: totalValue[0].value,
      lowStockItems: lowStockItems[0].count,
      outOfStockItems: outOfStockItems[0].count,
      recentMovements: recentMovements[0].count
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Stock management API running on port ${port}`);
});