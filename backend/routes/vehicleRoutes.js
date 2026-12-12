const express = require('express');
const {
  getVehicles,
  getMyOwnedVehicles,
  getVehicleById,
  createVehicle,
  updateVehicle,
  deleteVehicle,
} = require('../controllers/vehicleController');
const { protect, ownerOrAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/owner/mine', protect, ownerOrAdmin, getMyOwnedVehicles);
router.route('/').get(getVehicles).post(protect, ownerOrAdmin, createVehicle);

router
  .route('/:id')
  .get(getVehicleById)
  .put(protect, ownerOrAdmin, updateVehicle)
  .delete(protect, ownerOrAdmin, deleteVehicle);

module.exports = router;
