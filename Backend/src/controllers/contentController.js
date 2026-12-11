const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');

// Get all homepage content sections
const getHomepageContent = (req, res) => {
  console.log('📄 CONTENT: Fetching homepage content');
  
  const query = `
    SELECT * FROM homepage_content 
    WHERE is_active = TRUE 
    ORDER BY display_order ASC
  `;

  db.query(query, (err, results) => {
    if (err) {
      console.error('❌ Database error fetching homepage content:', err);
      return res.status(500).json({ message: 'Error fetching homepage content' });
    }

    console.log(`✅ Successfully fetched ${results.length} content sections`);
    res.json(results);
  });
};

// Get content by section name
const getContentBySection = (req, res) => {
  const { sectionName } = req.params;
  
  console.log('📄 CONTENT: Fetching content for section:', sectionName);
  
  const query = `
    SELECT * FROM homepage_content 
    WHERE section_name = ? AND is_active = TRUE
  `;

  db.query(query, [sectionName], (err, results) => {
    if (err) {
      console.error('❌ Database error fetching section content:', err);
      return res.status(500).json({ message: 'Error fetching section content' });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: 'Section not found' });
    }

    console.log(`✅ Successfully fetched content for section: ${sectionName}`);
    res.json(results[0]);
  });
};

// Update homepage content section
const updateHomepageContent = (req, res) => {
  const { sectionName } = req.params;
  const { title, content, subtitle, description, button_text, button_link, image_url } = req.body;
  
  console.log('📄 CONTENT: Updating content for section:', sectionName);
  
  // Check if user is admin
  if (req.user.role !== 'ADMIN') {
    console.log('❌ Access denied: User is not admin');
    return res.status(403).json({ message: 'Admin access required' });
  }

  const query = `
    UPDATE homepage_content 
    SET title = ?, content = ?, subtitle = ?, description = ?, 
        button_text = ?, button_link = ?, image_url = ?, updated_at = CURRENT_TIMESTAMP
    WHERE section_name = ?
  `;

  db.query(query, [title, content, subtitle, description, button_text, button_link, image_url, sectionName], (err, result) => {
    if (err) {
      console.error('❌ Database error updating content:', err);
      return res.status(500).json({ message: 'Error updating content' });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Section not found' });
    }

    console.log(`✅ Successfully updated content for section: ${sectionName}`);
    res.json({ message: 'Content updated successfully' });
  });
};

// Get all banners
const getAllBanners = (req, res) => {
  console.log('📄 CONTENT: Fetching all banners');
  
  const query = `
    SELECT * FROM homepage_banners 
    ORDER BY display_order ASC
  `;

  db.query(query, (err, results) => {
    if (err) {
      console.error('❌ Database error fetching banners:', err);
      return res.status(500).json({ message: 'Error fetching banners' });
    }

    console.log(`✅ Successfully fetched ${results.length} banners`);
    res.json(results);
  });
};

// Create new banner
const createBanner = (req, res) => {
  const { title, subtitle, description, image_url, button_text, button_link, display_order, status } = req.body;
  
  console.log('📄 CONTENT: Creating new banner');
  
  // Check if user is admin
  if (req.user.role !== 'ADMIN') {
    console.log('❌ Access denied: User is not admin');
    return res.status(403).json({ message: 'Admin access required' });
  }

  const bannerId = uuidv4();
  const query = `
    INSERT INTO homepage_banners (id, title, subtitle, description, image_url, button_text, button_link, display_order, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  db.query(query, [bannerId, title, subtitle, description, image_url, button_text, button_link, display_order, status], (err, result) => {
    if (err) {
      console.error('❌ Database error creating banner:', err);
      return res.status(500).json({ message: 'Error creating banner' });
    }

    console.log(`✅ Successfully created banner with ID: ${bannerId}`);
    res.status(201).json({ message: 'Banner created successfully', id: bannerId });
  });
};

// Update banner
const updateBanner = (req, res) => {
  const { bannerId } = req.params;
  const { title, subtitle, description, image_url, button_text, button_link, display_order, status } = req.body;
  
  console.log('📄 CONTENT: Updating banner:', bannerId);
  
  // Check if user is admin
  if (req.user.role !== 'ADMIN') {
    console.log('❌ Access denied: User is not admin');
    return res.status(403).json({ message: 'Admin access required' });
  }

  const query = `
    UPDATE homepage_banners 
    SET title = ?, subtitle = ?, description = ?, image_url = ?, 
        button_text = ?, button_link = ?, display_order = ?, status = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `;

  db.query(query, [title, subtitle, description, image_url, button_text, button_link, display_order, status, bannerId], (err, result) => {
    if (err) {
      console.error('❌ Database error updating banner:', err);
      return res.status(500).json({ message: 'Error updating banner' });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Banner not found' });
    }

    console.log(`✅ Successfully updated banner: ${bannerId}`);
    res.json({ message: 'Banner updated successfully' });
  });
};

// Delete banner
const deleteBanner = (req, res) => {
  const { bannerId } = req.params;
  
  console.log('📄 CONTENT: Deleting banner:', bannerId);
  
  // Check if user is admin
  if (req.user.role !== 'ADMIN') {
    console.log('❌ Access denied: User is not admin');
    return res.status(403).json({ message: 'Admin access required' });
  }

  const query = `DELETE FROM homepage_banners WHERE id = ?`;

  db.query(query, [bannerId], (err, result) => {
    if (err) {
      console.error('❌ Database error deleting banner:', err);
      return res.status(500).json({ message: 'Error deleting banner' });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Banner not found' });
    }

    console.log(`✅ Successfully deleted banner: ${bannerId}`);
    res.json({ message: 'Banner deleted successfully' });
  });
};

// Get all legacy items
const getLegacyItems = (req, res) => {
  console.log('📄 CONTENT: Fetching legacy items');
  
  const query = `
    SELECT * FROM legacy_items 
    WHERE is_active = TRUE 
    ORDER BY display_order ASC
  `;

  db.query(query, (err, results) => {
    if (err) {
      console.error('❌ Database error fetching legacy items:', err);
      return res.status(500).json({ message: 'Error fetching legacy items' });
    }

    console.log(`✅ Successfully fetched ${results.length} legacy items`);
    res.json(results);
  });
};

// Create legacy item
const createLegacyItem = (req, res) => {
  const { icon_class, title, description, display_order } = req.body;
  
  console.log('📄 CONTENT: Creating new legacy item');
  
  // Check if user is admin
  if (req.user.role !== 'ADMIN') {
    console.log('❌ Access denied: User is not admin');
    return res.status(403).json({ message: 'Admin access required' });
  }

  const itemId = uuidv4();
  const query = `
    INSERT INTO legacy_items (id, icon_class, title, description, display_order)
    VALUES (?, ?, ?, ?, ?)
  `;

  db.query(query, [itemId, icon_class, title, description, display_order], (err, result) => {
    if (err) {
      console.error('❌ Database error creating legacy item:', err);
      return res.status(500).json({ message: 'Error creating legacy item' });
    }

    console.log(`✅ Successfully created legacy item with ID: ${itemId}`);
    res.status(201).json({ message: 'Legacy item created successfully', id: itemId });
  });
};

// Update legacy item
const updateLegacyItem = (req, res) => {
  const { itemId } = req.params;
  const { icon_class, title, description, display_order, is_active } = req.body;
  
  console.log('📄 CONTENT: Updating legacy item:', itemId);
  
  // Check if user is admin
  if (req.user.role !== 'ADMIN') {
    console.log('❌ Access denied: User is not admin');
    return res.status(403).json({ message: 'Admin access required' });
  }

  const query = `
    UPDATE legacy_items 
    SET icon_class = ?, title = ?, description = ?, display_order = ?, 
        is_active = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `;

  db.query(query, [icon_class, title, description, display_order, is_active, itemId], (err, result) => {
    if (err) {
      console.error('❌ Database error updating legacy item:', err);
      return res.status(500).json({ message: 'Error updating legacy item' });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Legacy item not found' });
    }

    console.log(`✅ Successfully updated legacy item: ${itemId}`);
    res.json({ message: 'Legacy item updated successfully' });
  });
};

// Delete legacy item
const deleteLegacyItem = (req, res) => {
  const { itemId } = req.params;
  
  console.log('📄 CONTENT: Deleting legacy item:', itemId);
  
  // Check if user is admin
  if (req.user.role !== 'ADMIN') {
    console.log('❌ Access denied: User is not admin');
    return res.status(403).json({ message: 'Admin access required' });
  }

  const query = `DELETE FROM legacy_items WHERE id = ?`;

  db.query(query, [itemId], (err, result) => {
    if (err) {
      console.error('❌ Database error deleting legacy item:', err);
      return res.status(500).json({ message: 'Error deleting legacy item' });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Legacy item not found' });
    }

    console.log(`✅ Successfully deleted legacy item: ${itemId}`);
    res.json({ message: 'Legacy item deleted successfully' });
  });
};

// Get all specialties
const getSpecialties = (req, res) => {
  console.log('📄 CONTENT: Fetching specialties');
  
  const query = `
    SELECT * FROM specialties 
    WHERE is_active = TRUE 
    ORDER BY display_order ASC
  `;

  db.query(query, (err, results) => {
    if (err) {
      console.error('❌ Database error fetching specialties:', err);
      return res.status(500).json({ message: 'Error fetching specialties' });
    }

    console.log(`✅ Successfully fetched ${results.length} specialties`);
    res.json(results);
  });
};

// Create specialty
const createSpecialty = (req, res) => {
  const { title, description, icon_class, gradient_from, gradient_to, hover_color, text_color, secondary_icon, display_order } = req.body;
  
  console.log('📄 CONTENT: Creating new specialty');
  
  // Check if user is admin
  if (req.user.role !== 'ADMIN') {
    console.log('❌ Access denied: User is not admin');
    return res.status(403).json({ message: 'Admin access required' });
  }

  const specialtyId = uuidv4();
  const query = `
    INSERT INTO specialties (id, title, description, icon_class, gradient_from, gradient_to, hover_color, text_color, secondary_icon, display_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  db.query(query, [specialtyId, title, description, icon_class, gradient_from, gradient_to, hover_color, text_color, secondary_icon, display_order], (err, result) => {
    if (err) {
      console.error('❌ Database error creating specialty:', err);
      return res.status(500).json({ message: 'Error creating specialty' });
    }

    console.log(`✅ Successfully created specialty with ID: ${specialtyId}`);
    res.status(201).json({ message: 'Specialty created successfully', id: specialtyId });
  });
};

// Update specialty
const updateSpecialty = (req, res) => {
  const { specialtyId } = req.params;
  const { title, description, icon_class, gradient_from, gradient_to, hover_color, text_color, secondary_icon, display_order, is_active } = req.body;
  
  console.log('📄 CONTENT: Updating specialty:', specialtyId);
  
  // Check if user is admin
  if (req.user.role !== 'ADMIN') {
    console.log('❌ Access denied: User is not admin');
    return res.status(403).json({ message: 'Admin access required' });
  }

  const query = `
    UPDATE specialties 
    SET title = ?, description = ?, icon_class = ?, gradient_from = ?, gradient_to = ?, 
        hover_color = ?, text_color = ?, secondary_icon = ?, display_order = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `;

  db.query(query, [title, description, icon_class, gradient_from, gradient_to, hover_color, text_color, secondary_icon, display_order, is_active, specialtyId], (err, result) => {
    if (err) {
      console.error('❌ Database error updating specialty:', err);
      return res.status(500).json({ message: 'Error updating specialty' });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Specialty not found' });
    }

    console.log(`✅ Successfully updated specialty: ${specialtyId}`);
    res.json({ message: 'Specialty updated successfully' });
  });
};

// Delete specialty
const deleteSpecialty = (req, res) => {
  const { specialtyId } = req.params;
  
  console.log('📄 CONTENT: Deleting specialty:', specialtyId);
  
  // Check if user is admin
  if (req.user.role !== 'ADMIN') {
    console.log('❌ Access denied: User is not admin');
    return res.status(403).json({ message: 'Admin access required' });
  }

  const query = `DELETE FROM specialties WHERE id = ?`;

  db.query(query, [specialtyId], (err, result) => {
    if (err) {
      console.error('❌ Database error deleting specialty:', err);
      return res.status(500).json({ message: 'Error deleting specialty' });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Specialty not found' });
    }

    console.log(`✅ Successfully deleted specialty: ${specialtyId}`);
    res.json({ message: 'Specialty deleted successfully' });
  });
};

// Get all contact information
const getContactInfo = (req, res) => {
  console.log('📄 CONTENT: Fetching contact information');
  
  const query = `
    SELECT * FROM contact_info 
    WHERE is_active = TRUE 
    ORDER BY display_order ASC
  `;

  db.query(query, (err, results) => {
    if (err) {
      console.error('❌ Database error fetching contact info:', err);
      return res.status(500).json({ message: 'Error fetching contact information' });
    }

    console.log(`✅ Successfully fetched ${results.length} contact items`);
    res.json(results);
  });
};

// Update contact information
const updateContactInfo = (req, res) => {
  const { contactType } = req.params;
  const { title, value, icon_class, display_order } = req.body;
  
  console.log('📄 CONTENT: Updating contact info:', contactType);
  
  // Check if user is admin
  if (req.user.role !== 'ADMIN') {
    console.log('❌ Access denied: User is not admin');
    return res.status(403).json({ message: 'Admin access required' });
  }

  const query = `
    UPDATE contact_info 
    SET title = ?, value = ?, icon_class = ?, display_order = ?, updated_at = CURRENT_TIMESTAMP
    WHERE contact_type = ?
  `;

  db.query(query, [title, value, icon_class, display_order, contactType], (err, result) => {
    if (err) {
      console.error('❌ Database error updating contact info:', err);
      return res.status(500).json({ message: 'Error updating contact information' });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Contact information not found' });
    }

    console.log(`✅ Successfully updated contact info: ${contactType}`);
    res.json({ message: 'Contact information updated successfully' });
  });
};

module.exports = {
  getHomepageContent,
  getContentBySection,
  updateHomepageContent,
  getAllBanners,
  createBanner,
  updateBanner,
  deleteBanner,
  getLegacyItems,
  createLegacyItem,
  updateLegacyItem,
  deleteLegacyItem,
  getSpecialties,
  createSpecialty,
  updateSpecialty,
  deleteSpecialty,
  getContactInfo,
  updateContactInfo
}; 