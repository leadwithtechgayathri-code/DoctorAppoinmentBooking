const db = require('./src/config/database');

async function checkAndPopulateContentTables() {
  console.log('🔍 Checking content management tables...');
  
  // Check if tables exist
  const tables = ['homepage_content', 'homepage_banners', 'legacy_items', 'specialties', 'contact_info'];
  
  for (const table of tables) {
    try {
      const [results] = await db.promise().query(`SHOW TABLES LIKE '${table}'`);
      if (results.length === 0) {
        console.log(`❌ Table ${table} does not exist. Creating...`);
        await createTable(table);
      } else {
        console.log(`✅ Table ${table} exists`);
      }
    } catch (error) {
      console.error(`❌ Error checking table ${table}:`, error);
    }
  }
  
  // Check if data exists
  try {
    const [contentResults] = await db.promise().query('SELECT COUNT(*) as count FROM homepage_content');
    const [bannerResults] = await db.promise().query('SELECT COUNT(*) as count FROM homepage_banners');
    
    console.log(`📊 Homepage content records: ${contentResults[0].count}`);
    console.log(`📊 Banner records: ${bannerResults[0].count}`);
    
    if (contentResults[0].count === 0) {
      console.log('📝 Populating sample content data...');
      await populateSampleData();
    }
    
  } catch (error) {
    console.error('❌ Error checking data:', error);
  }
  
  process.exit(0);
}

async function createTable(tableName) {
  const tableQueries = {
    homepage_content: `
      CREATE TABLE homepage_content (
        id VARCHAR(50) PRIMARY KEY,
        section_name VARCHAR(100) NOT NULL UNIQUE,
        title VARCHAR(255),
        content TEXT,
        subtitle VARCHAR(255),
        description TEXT,
        button_text VARCHAR(100),
        button_link VARCHAR(255),
        image_url TEXT,
        display_order INT DEFAULT 0,
        is_active BOOLEAN DEFAULT TRUE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `,
    homepage_banners: `
      CREATE TABLE homepage_banners (
        id VARCHAR(50) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        subtitle VARCHAR(255),
        description TEXT,
        image_url TEXT NOT NULL,
        button_text VARCHAR(100),
        button_link VARCHAR(255),
        display_order INT DEFAULT 0,
        status ENUM('active', 'inactive') DEFAULT 'active',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `,
    legacy_items: `
      CREATE TABLE legacy_items (
        id VARCHAR(50) PRIMARY KEY,
        icon_class VARCHAR(100),
        title VARCHAR(255) NOT NULL,
        description TEXT,
        display_order INT DEFAULT 0,
        is_active BOOLEAN DEFAULT TRUE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `,
    specialties: `
      CREATE TABLE specialties (
        id VARCHAR(50) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        icon_class VARCHAR(100),
        gradient_from VARCHAR(50),
        gradient_to VARCHAR(50),
        hover_color VARCHAR(50),
        text_color VARCHAR(50),
        secondary_icon VARCHAR(100),
        display_order INT DEFAULT 0,
        is_active BOOLEAN DEFAULT TRUE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `,
    contact_info: `
      CREATE TABLE contact_info (
        id VARCHAR(50) PRIMARY KEY,
        contact_type VARCHAR(50) NOT NULL UNIQUE,
        title VARCHAR(255),
        value TEXT NOT NULL,
        icon_class VARCHAR(100),
        display_order INT DEFAULT 0,
        is_active BOOLEAN DEFAULT TRUE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `
  };
  
  await db.promise().query(tableQueries[tableName]);
  console.log(`✅ Created table ${tableName}`);
}

async function populateSampleData() {
  const { v4: uuidv4 } = require('uuid');
  
  // Insert homepage content
  const contentData = [
    {
      id: 'about-001',
      section_name: 'about',
      title: 'ABOUT US',
      content: 'StreamHawkX Hospital, located in the heart of Coimbatore, was established in the year 2000 by the Tamil Nadu Government Charitable Trust with the noble mission of providing specialized medical care for women and children. Over the years, this esteemed institution has evolved into a multispecialty healthcare center, offering a comprehensive range of medical services under one roof.\n\nFrom its humble beginnings as a dedicated facility for maternal and pediatric care, StreamHawkX Hospital has expanded its expertise across multiple medical disciplines, ensuring high-quality treatment and compassionate healthcare for patients of all ages. The hospital is equipped with state-of-the-art medical technology, modern infrastructure, and a team of highly qualified doctors, surgeons, and healthcare professionals committed to delivering excellence in patient care.'
    },
    {
      id: 'legacy-001',
      section_name: 'legacy',
      title: 'A LEGACY OF TRUST, VALUE AND REPUTATION'
    },
    {
      id: 'specialties-001',
      section_name: 'specialties',
      title: 'OUR SPECIALTIES',
      content: 'StreamHawkX Hospital offers a comprehensive range of medical specialties with cutting-edge technology and world-class healthcare professionals. Experience excellence in every aspect of your healthcare journey.'
    },
    {
      id: 'find-doctor-001',
      section_name: 'find-doctor',
      title: 'Avoid Hassles & Delays',
      subtitle: 'Have StreamHawk Online Service better and quicker!',
      description: 'Don\'t worry! Find your doctor online! Book as you wish with ease. We offer you a free channel to service, make your appointment now.',
      button_text: 'Find Doctors'
    }
  ];
  
  for (const content of contentData) {
    await db.promise().query('INSERT INTO homepage_content SET ?', content);
  }
  
  // Insert banners
  const bannerData = [
    {
      id: 'banner-001',
      title: 'Experience Unmatched Excellence at StreamHawkX Hospital',
      subtitle: 'India\'s Premier Medical Destination',
      description: 'Discover world-class healthcare services and compassionate care in the heart of Coimbatore. Our dedicated team of specialists ensures every patient receives personalized attention and state-of-the-art treatment.',
      image_url: '/assets/banner-1.jpg',
      button_text: 'Learn More',
      button_link: '#',
      display_order: 1
    },
    {
      id: 'banner-002',
      title: 'Round-the-Clock Emergency Medical Services',
      subtitle: 'Immediate Assistance When Every Second Counts',
      description: 'Our responsive emergency care team is equipped to handle critical situations with speed and precision. Experience care that not only saves lives but also restores hope during urgent moments.',
      image_url: '/assets/banner-2.jpg',
      button_text: 'Emergency Info',
      button_link: '#',
      display_order: 2
    }
  ];
  
  for (const banner of bannerData) {
    await db.promise().query('INSERT INTO homepage_banners SET ?', banner);
  }
  
  // Insert legacy items
  const legacyData = [
    {
      id: 'legacy-item-001',
      icon_class: 'fas fa-history',
      title: '24+ Years of Service',
      description: 'Comprehensive healthcare and medical services provided to the Coimbatore community for over two decades',
      display_order: 1
    },
    {
      id: 'legacy-item-002',
      icon_class: 'fas fa-eye',
      title: '1+ Visionary',
      description: 'Focused on a mission to make healthcare accessible, affordable, and reliable to everyone',
      display_order: 2
    },
    {
      id: 'legacy-item-003',
      icon_class: 'fas fa-building',
      title: '32+ Departments',
      description: 'Comprehensive multidisciplinary healthcare with specialists across all major medical fields',
      display_order: 3
    }
  ];
  
  for (const legacy of legacyData) {
    await db.promise().query('INSERT INTO legacy_items SET ?', legacy);
  }
  
  // Insert specialties
  const specialtyData = [
    {
      id: 'specialty-001',
      title: 'Critical Medicine',
      description: 'Our intensive care unit provides 24/7 monitoring and treatment for critically ill patients with state-of-the-art equipment and specialized medical team.',
      icon_class: 'fas fa-hands-helping',
      gradient_from: 'from-teal-600',
      gradient_to: 'to-teal-700',
      hover_color: 'hover:bg-teal-600',
      text_color: 'text-teal-600',
      secondary_icon: 'fas fa-heartbeat',
      display_order: 1
    },
    {
      id: 'specialty-002',
      title: 'Cardiology',
      description: 'Advanced cardiac care center offering comprehensive heart health services including diagnostics, treatment, and preventive care using cutting-edge technology.',
      icon_class: 'fas fa-heartbeat',
      gradient_from: 'from-teal-600',
      gradient_to: 'to-teal-700',
      hover_color: 'hover:bg-teal-600',
      text_color: 'text-teal-600',
      secondary_icon: 'fas fa-heart',
      display_order: 2
    },
    {
      id: 'specialty-003',
      title: 'General Surgery',
      description: 'Comprehensive surgical services including minimally invasive procedures, advanced laparoscopic surgery, and specialized operations with experienced surgeons.',
      icon_class: 'fas fa-procedures',
      gradient_from: 'from-teal-600',
      gradient_to: 'to-teal-700',
      hover_color: 'hover:bg-teal-600',
      text_color: 'text-teal-600',
      secondary_icon: 'fas fa-surgical-tools',
      display_order: 3
    }
  ];
  
  for (const specialty of specialtyData) {
    await db.promise().query('INSERT INTO specialties SET ?', specialty);
  }
  
  // Insert contact info
  const contactData = [
    {
      id: 'contact-001',
      contact_type: 'emergency_phone',
      title: 'Emergency Contact',
      value: '999-999-1234',
      icon_class: 'fas fa-phone',
      display_order: 1
    },
    {
      id: 'contact-002',
      contact_type: 'hospital_address',
      title: 'Hospital Address',
      value: '123, Main Street, Coimbatore, India, PIN-641001',
      icon_class: 'fas fa-map-marker-alt',
      display_order: 2
    }
  ];
  
  for (const contact of contactData) {
    await db.promise().query('INSERT INTO contact_info SET ?', contact);
  }
  
  console.log('✅ Sample data populated successfully');
}

checkAndPopulateContentTables().catch(console.error); 