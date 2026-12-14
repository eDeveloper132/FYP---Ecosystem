import { Router } from 'express';
import * as authCtrl from '../../controllers/procurement/auth.controller.js';
import * as employeesCtrl from '../../controllers/procurement/employees.controller.js';
import * as itemsCtrl from '../../controllers/procurement/items.controller.js';
import * as itemRequestsCtrl from '../../controllers/procurement/item-requests.controller.js';
import * as purchasedItemsCtrl from '../../controllers/procurement/purchased-items.controller.js';
import * as usersCtrl from '../../controllers/procurement/users.controller.js';
import {
  verifyProcurementJWT,
  verifyProcurementRoles
} from '../../middlewares/procurement-auth.middleware.js';
import { PROCUREMENT_ROLES } from '../../types/procurement.types.js';

const router = Router();

// Health check
router.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'Procurement System API (Express + Mongoose)'
  });
});

// Public auth routes
router.post('/register', authCtrl.handleRegister);
router.post('/auth', authCtrl.handleLogin);
router.post('/login', authCtrl.handleLogin);
router.get('/refresh', authCtrl.handleRefreshToken);
router.get('/logout', authCtrl.handleLogout);
router.post('/logout', authCtrl.handleLogout);

// All resource routes below require a valid Procurement Bearer access token
router.use(verifyProcurementJWT);

router.get('/me', authCtrl.handleMe);

// Employees
router
  .route('/employees')
  .get(employeesCtrl.getAllEmployees)
  .post(
    verifyProcurementRoles(PROCUREMENT_ROLES.Admin, PROCUREMENT_ROLES.Editor),
    employeesCtrl.createNewEmployee
  )
  .put(
    verifyProcurementRoles(PROCUREMENT_ROLES.Admin, PROCUREMENT_ROLES.Editor),
    employeesCtrl.updateEmployee
  )
  .delete(verifyProcurementRoles(PROCUREMENT_ROLES.Admin), employeesCtrl.deleteEmployee);
router.get('/employees/:id', employeesCtrl.getEmployee);

// Items (Supplier catalog)
router
  .route('/items')
  .get(itemsCtrl.getAllItems)
  .post(verifyProcurementRoles(PROCUREMENT_ROLES.Supplier), itemsCtrl.createNewItem)
  .put(verifyProcurementRoles(PROCUREMENT_ROLES.Supplier), itemsCtrl.updateItem)
  .delete(verifyProcurementRoles(PROCUREMENT_ROLES.Supplier), itemsCtrl.deleteItem);
router.get('/items/:id', itemsCtrl.getItem);

// Item Requests
router
  .route('/itemRequests')
  .get(itemRequestsCtrl.getAllItemRequests)
  .post(verifyProcurementRoles(PROCUREMENT_ROLES.Employee), itemRequestsCtrl.createNewItemRequest)
  .put(
    verifyProcurementRoles(PROCUREMENT_ROLES.Employee, PROCUREMENT_ROLES.Supplier),
    itemRequestsCtrl.updateItemRequest
  )
  .delete(verifyProcurementRoles(PROCUREMENT_ROLES.Employee), itemRequestsCtrl.deleteItemRequest);
router.get('/itemRequests/:id', itemRequestsCtrl.getItemRequest);

// Purchased Items
router
  .route('/purchasedItems')
  .get(purchasedItemsCtrl.getAllPurchasedItems)
  .post(verifyProcurementRoles(PROCUREMENT_ROLES.Employee), purchasedItemsCtrl.createNewItemPurchase)
  .put(verifyProcurementRoles(PROCUREMENT_ROLES.Company), purchasedItemsCtrl.updateItemPurchase)
  .delete(verifyProcurementRoles(PROCUREMENT_ROLES.Employee), purchasedItemsCtrl.deleteItemPurchase);
router.get('/purchasedItems/:id', purchasedItemsCtrl.getItemPurchase);

// Users (Admin only)
router
  .route('/users')
  .get(verifyProcurementRoles(PROCUREMENT_ROLES.Admin), usersCtrl.getAllUsers)
  .put(verifyProcurementRoles(PROCUREMENT_ROLES.Admin), usersCtrl.updateUserRoles)
  .delete(verifyProcurementRoles(PROCUREMENT_ROLES.Admin), usersCtrl.deleteUser);
router.get('/users/:id', verifyProcurementRoles(PROCUREMENT_ROLES.Admin), usersCtrl.getUser);

export default router;
