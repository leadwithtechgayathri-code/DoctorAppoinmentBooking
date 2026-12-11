const express = require('express');
const router = express.Router();
const contentController = require('../controllers/contentController');
const { authenticateToken } = require('../middleware/auth');

// Public routes (GET endpoints for reading content)
router.get('/homepage', contentController.getHomepageContent);
router.get('/homepage/:sectionName', contentController.getContentBySection);
router.get('/banners', contentController.getAllBanners);
router.get('/legacy-items', contentController.getLegacyItems);
router.get('/specialties', contentController.getSpecialties);
router.get('/contact-info', contentController.getContactInfo);

// Protected routes (POST/PUT/DELETE endpoints for admin operations)
router.put('/homepage/:sectionName', authenticateToken, contentController.updateHomepageContent);
router.post('/banners', authenticateToken, contentController.createBanner);
router.put('/banners/:bannerId', authenticateToken, contentController.updateBanner);
router.delete('/banners/:bannerId', authenticateToken, contentController.deleteBanner);
router.post('/legacy-items', authenticateToken, contentController.createLegacyItem);
router.put('/legacy-items/:itemId', authenticateToken, contentController.updateLegacyItem);
router.delete('/legacy-items/:itemId', authenticateToken, contentController.deleteLegacyItem);
router.post('/specialties', authenticateToken, contentController.createSpecialty);
router.put('/specialties/:specialtyId', authenticateToken, contentController.updateSpecialty);
router.delete('/specialties/:specialtyId', authenticateToken, contentController.deleteSpecialty);
router.put('/contact-info/:contactType', authenticateToken, contentController.updateContactInfo);

module.exports = router; 