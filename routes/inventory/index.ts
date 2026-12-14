import { Router } from 'express';
import * as authCtrl from '../../controllers/inventory/auth.controller.js';
import * as businessCtrl from '../../controllers/inventory/business.controller.js';
import * as categoryCtrl from '../../controllers/inventory/category.controller.js';
import * as itemCtrl from '../../controllers/inventory/item.controller.js';
import * as stockCtrl from '../../controllers/inventory/stock.controller.js';
import * as supplierCtrl from '../../controllers/inventory/supplier.controller.js';
import * as transactionCtrl from '../../controllers/inventory/transaction.controller.js';
import { requireInventoryAuth } from '../../middlewares/inventory-auth.middleware.js';

const router = Router();

// Health check
router.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'Inventory Management System API (Express + Mongoose)'
  });
});

// Auth & User Management (/users/*)
router.post('/users/login', authCtrl.login);
router.post('/users/register', requireInventoryAuth, authCtrl.register);
router.get('/users/profile', requireInventoryAuth, authCtrl.profile);
router.post('/users/logout', requireInventoryAuth, authCtrl.logout);
router.get('/users', requireInventoryAuth, authCtrl.listUsers);

// Business Management (/business/*)
router.get('/business', requireInventoryAuth, businessCtrl.getBusinesses);
router.post('/business', requireInventoryAuth, businessCtrl.createBusiness);
router.get('/business/:pk', requireInventoryAuth, businessCtrl.getBusinesses);
router.put('/business/:pk', requireInventoryAuth, businessCtrl.updateBusiness);
router.patch('/business/:pk', requireInventoryAuth, businessCtrl.updateBusiness);
router.delete('/business/:pk', requireInventoryAuth, businessCtrl.deleteBusiness);

// Category Management (/categories/* — Django paths + RESTful paths)
router.get('/categories', categoryCtrl.listCategories);
router.post('/categories', categoryCtrl.createCategory);
router.post('/categories/create', categoryCtrl.createCategory);
router.get('/categories/one/:pk', categoryCtrl.getCategoryById);
router.get('/categories/update/:pk', categoryCtrl.getCategoryById);
router.put('/categories/update/:pk', categoryCtrl.updateCategory);
router.patch('/categories/update/:pk', categoryCtrl.updateCategory);
router.delete('/categories/delete/:pk', categoryCtrl.deleteCategory);
router.get('/categories/:pk', categoryCtrl.getCategoryById);
router.put('/categories/:pk', categoryCtrl.updateCategory);
router.patch('/categories/:pk', categoryCtrl.updateCategory);
router.delete('/categories/:pk', categoryCtrl.deleteCategory);

// Item Management (/items/* — Django paths + RESTful paths)
router.get('/items', itemCtrl.listItems);
router.post('/items', itemCtrl.createItem);
router.post('/items/create', itemCtrl.createItem);
router.get('/items/one/:pk', itemCtrl.getItemById);
router.get('/items/update/:pk', itemCtrl.getItemById);
router.put('/items/update/:pk', itemCtrl.updateItem);
router.patch('/items/update/:pk', itemCtrl.updateItem);
router.delete('/items/delete/:pk', itemCtrl.deleteItem);
router.get('/items/:pk', itemCtrl.getItemById);
router.put('/items/:pk', itemCtrl.updateItem);
router.patch('/items/:pk', itemCtrl.updateItem);
router.delete('/items/:pk', itemCtrl.deleteItem);

// Stock Management (/stocks/* — Django paths + RESTful paths)
router.get('/stocks', stockCtrl.listStocks);
router.post('/stocks', stockCtrl.createStock);
router.post('/stocks/create', stockCtrl.createStock);
router.get('/stocks/one/:pk', stockCtrl.getStockById);
router.get('/stocks/update/:pk', stockCtrl.getStockById);
router.put('/stocks/update/:pk', stockCtrl.updateStock);
router.patch('/stocks/update/:pk', stockCtrl.updateStock);
router.delete('/stocks/delete/:pk', stockCtrl.deleteStock);
router.get('/stocks/:pk', stockCtrl.getStockById);
router.put('/stocks/:pk', stockCtrl.updateStock);
router.patch('/stocks/:pk', stockCtrl.updateStock);
router.delete('/stocks/:pk', stockCtrl.deleteStock);

// Supplier Management (/suppliers/* — Django paths + RESTful paths)
router.get('/suppliers', supplierCtrl.listSuppliers);
router.post('/suppliers', supplierCtrl.createSupplier);
router.post('/suppliers/create', supplierCtrl.createSupplier);
router.get('/suppliers/one/:pk', supplierCtrl.getSupplierById);
router.get('/suppliers/update/:pk', supplierCtrl.getSupplierById);
router.put('/suppliers/update/:pk', supplierCtrl.updateSupplier);
router.patch('/suppliers/update/:pk', supplierCtrl.updateSupplier);
router.delete('/suppliers/delete/:pk', supplierCtrl.deleteSupplier);
router.get('/suppliers/:pk', supplierCtrl.getSupplierById);
router.put('/suppliers/:pk', supplierCtrl.updateSupplier);
router.patch('/suppliers/:pk', supplierCtrl.updateSupplier);
router.delete('/suppliers/:pk', supplierCtrl.deleteSupplier);

// Transaction Management (/transactions/* — Django paths + RESTful paths)
router.get('/transactions', transactionCtrl.listTransactions);
router.post('/transactions', transactionCtrl.createTransaction);
router.post('/transactions/create', transactionCtrl.createTransaction);
router.get('/transactions/one/:pk', transactionCtrl.getTransactionById);
router.get('/transactions/update/:pk', transactionCtrl.getTransactionById);
router.put('/transactions/update/:pk', transactionCtrl.updateTransaction);
router.patch('/transactions/update/:pk', transactionCtrl.updateTransaction);
router.delete('/transactions/delete/:pk', transactionCtrl.deleteTransaction);
router.get('/transactions/:pk', transactionCtrl.getTransactionById);
router.put('/transactions/:pk', transactionCtrl.updateTransaction);
router.patch('/transactions/:pk', transactionCtrl.updateTransaction);
router.delete('/transactions/:pk', transactionCtrl.deleteTransaction);

export default router;
