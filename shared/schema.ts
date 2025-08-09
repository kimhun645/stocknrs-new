import { pgTable, uuid, varchar, text, timestamp, decimal, integer, serial, date, jsonb, index } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Categories table
export const categories = pgTable('categories', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull().unique(),
  description: text('description'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow()
});

// Suppliers table
export const suppliers = pgTable('suppliers', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  phone: varchar('phone', { length: 50 }),
  address: text('address'),
  contactPerson: varchar('contact_person', { length: 255 }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow()
});

// Products table
export const products = pgTable('products', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  sku: varchar('sku', { length: 100 }).notNull().unique(),
  description: text('description'),
  categoryId: uuid('category_id').references(() => categories.id, { onDelete: 'set null' }),
  supplierId: uuid('supplier_id').references(() => suppliers.id, { onDelete: 'set null' }),
  unitPrice: decimal('unit_price', { precision: 10, scale: 2 }).notNull().default('0'),
  currentStock: integer('current_stock').notNull().default(0),
  minStock: integer('min_stock').notNull().default(0),
  maxStock: integer('max_stock'),
  unit: varchar('unit', { length: 50 }).default('ชิ้น'),
  location: varchar('location', { length: 255 }),
  barcode: varchar('barcode', { length: 255 }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow()
}, (table) => ({
  skuIdx: index('idx_products_sku').on(table.sku),
  categoryIdx: index('idx_products_category_id').on(table.categoryId),
  supplierIdx: index('idx_products_supplier_id').on(table.supplierId),
}));

// Movements table
export const movements = pgTable('movements', {
  id: uuid('id').primaryKey().defaultRandom(),
  productId: uuid('product_id').references(() => products.id, { onDelete: 'cascade' }),
  type: varchar('type', { length: 10 }).notNull(),
  quantity: integer('quantity').notNull(),
  reason: varchar('reason', { length: 255 }),
  reference: varchar('reference', { length: 255 }),
  notes: text('notes'),
  createdBy: varchar('created_by', { length: 255 }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow()
}, (table) => ({
  productIdx: index('idx_movements_product_id').on(table.productId),
  typeIdx: index('idx_movements_type').on(table.type),
  createdAtIdx: index('idx_movements_created_at').on(table.createdAt),
}));

// Account codes table
export const accountCodes = pgTable('account_codes', {
  id: serial('id').primaryKey(),
  code: varchar('code', { length: 50 }).notNull().unique(),
  name: varchar('name', { length: 255 }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow()
});

// Budget requests table
export const budgetRequests = pgTable('budget_requests', {
  id: serial('id').primaryKey(),
  requestNo: varchar('request_no', { length: 100 }).notNull().unique(),
  requester: varchar('requester', { length: 255 }).notNull(),
  requestDate: date('request_date').notNull(),
  accountCode: varchar('account_code', { length: 50 }).notNull(),
  accountName: varchar('account_name', { length: 255 }),
  amount: decimal('amount', { precision: 12, scale: 2 }).notNull(),
  note: text('note'),
  materialList: jsonb('material_list').default([]),
  status: varchar('status', { length: 20 }).notNull().default('PENDING'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow()
}, (table) => ({
  statusIdx: index('idx_budget_requests_status').on(table.status),
  requesterIdx: index('idx_budget_requests_requester').on(table.requester),
  requestDateIdx: index('idx_budget_requests_request_date').on(table.requestDate),
}));

// Approvals table
export const approvals = pgTable('approvals', {
  id: uuid('id').primaryKey().defaultRandom(),
  requestId: integer('request_id').references(() => budgetRequests.id, { onDelete: 'cascade' }),
  decision: varchar('decision', { length: 20 }).notNull(),
  remark: text('remark'),
  approverName: varchar('approver_name', { length: 255 }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow()
}, (table) => ({
  requestIdx: index('idx_approvals_request_id').on(table.requestId),
}));

// Relations
export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products)
}));

export const suppliersRelations = relations(suppliers, ({ many }) => ({
  products: many(products)
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id]
  }),
  supplier: one(suppliers, {
    fields: [products.supplierId],
    references: [suppliers.id]
  }),
  movements: many(movements)
}));

export const movementsRelations = relations(movements, ({ one }) => ({
  product: one(products, {
    fields: [movements.productId],
    references: [products.id]
  })
}));

export const budgetRequestsRelations = relations(budgetRequests, ({ many }) => ({
  approvals: many(approvals)
}));

export const approvalsRelations = relations(approvals, ({ one }) => ({
  budgetRequest: one(budgetRequests, {
    fields: [approvals.requestId],
    references: [budgetRequests.id]
  })
}));