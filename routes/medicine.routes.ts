import { Router } from 'express';
import {
  createMedicine,
  deleteMedicine,
  findMedicineByBarcode,
  getAllMedicines,
  getMedicineById,
  searchMedicines,
  searchMedicinesByBarcode,
  updateMedicine,
  updateMedicineStatus
} from '../controllers/medicine.controller.js';
import { authenticate, authorizeRoles } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(authenticate);

// Specific lookup routes MUST precede /:id
router.get('/search', authorizeRoles('ADMIN', 'STOCK_KEEPER', 'CASHIER'), searchMedicines);
router.get('/barcode/search', authorizeRoles('ADMIN', 'STOCK_KEEPER', 'CASHIER'), searchMedicinesByBarcode);
router.get('/barcode/:barcode', authorizeRoles('ADMIN', 'STOCK_KEEPER', 'CASHIER'), findMedicineByBarcode);

router.get('/', authorizeRoles('ADMIN', 'STOCK_KEEPER', 'STOCK_MONITOR'), getAllMedicines);
router.post('/', authorizeRoles('ADMIN', 'STOCK_KEEPER'), createMedicine);
router.get('/:id', authorizeRoles('ADMIN', 'STOCK_KEEPER', 'CASHIER'), getMedicineById);
router.put('/:id/status', authorizeRoles('ADMIN', 'STOCK_KEEPER'), updateMedicineStatus);
router.put('/:id', authorizeRoles('ADMIN', 'STOCK_KEEPER'), updateMedicine);
router.delete('/:id', authorizeRoles('ADMIN', 'STOCK_KEEPER'), deleteMedicine);

export default router;
