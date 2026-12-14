import { Router } from 'express';
import {
  addBarcodesToBatch,
  createBatch,
  deleteBarcodesFromBatch,
  deleteBatch,
  getAllBatches,
  getBarcodesByBatch,
  getBatchByBarcode,
  getBatchById,
  getBatchesByMedicine,
  getExpiredBatches,
  getLowStockBatches,
  updateBatch,
  updateStock
} from '../controllers/batch.controller.js';
import { authenticate, authorizeRoles } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(authenticate);

// Static & specific routes MUST precede /:id
router.get('/medicine/:medicineId', authorizeRoles('ADMIN', 'STOCK_MONITOR', 'STOCK_KEEPER', 'CASHIER'), getBatchesByMedicine);
router.get('/expired', authorizeRoles('ADMIN', 'STOCK_MONITOR', 'STOCK_KEEPER'), getExpiredBatches);
router.get('/low-stock', authorizeRoles('ADMIN', 'STOCK_MONITOR', 'STOCK_KEEPER'), getLowStockBatches);
router.get('/barcode/:barcode', authorizeRoles('ADMIN', 'STOCK_MONITOR', 'STOCK_KEEPER', 'CASHIER'), getBatchByBarcode);

router.get('/', authorizeRoles('ADMIN', 'STOCK_MONITOR', 'STOCK_KEEPER'), getAllBatches);
router.post('/', authorizeRoles('ADMIN', 'STOCK_KEEPER'), createBatch);
router.get('/:id', authorizeRoles('ADMIN', 'STOCK_MONITOR', 'STOCK_KEEPER'), getBatchById);
router.put('/:id/stock', authorizeRoles('ADMIN', 'STOCK_KEEPER', 'STOCK_MONITOR'), updateStock);
router.put('/:id', authorizeRoles('ADMIN', 'STOCK_KEEPER', 'STOCK_MONITOR'), updateBatch);
router.delete('/:id', authorizeRoles('ADMIN', 'STOCK_KEEPER', 'STOCK_MONITOR'), deleteBatch);

router.get('/:id/barcodes', authorizeRoles('ADMIN', 'STOCK_MONITOR', 'STOCK_KEEPER'), getBarcodesByBatch);
router.post('/:id/barcodes', authorizeRoles('ADMIN', 'STOCK_KEEPER'), addBarcodesToBatch);
router.delete('/:id/barcodes', authorizeRoles('ADMIN', 'STOCK_KEEPER'), deleteBarcodesFromBatch);

export default router;
