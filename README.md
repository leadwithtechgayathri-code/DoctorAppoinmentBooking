# Doctor Appointment System

A full-stack web application for managing doctor appointments with separate interfaces for administrators, doctors, and patients.

## 🏥 Features

### For Administrators
- **Patient Management**: View, update, and manage patient profiles
- **Doctor Management**: Add, edit, and manage doctor profiles and schedules
- **Appointment Oversight**: Monitor all appointments and manage reschedule requests
- **System Administration**: Manage system data and user accounts
- **Content Management**: Update website content, banners, and contact information

### For Doctors
- **Profile Management**: Update personal and professional information
- **Schedule Management**: Create and manage appointment slots
- **Patient Appointments**: View and manage patient appointments
- **Dashboard**: Overview of appointments, patients, and performance metrics

### For Patients
- **Profile Setup**: Complete medical history and personal information
- **Doctor Search**: Find and book appointments with available doctors
- **Appointment Management**: Book, cancel, and reschedule appointments
- **Medical Records**: Access and update medical history

### Public Features
- **Doctor Directory**: Browse available doctors and specialties
- **Appointment Booking**: Book appointments without registration
- **Content Display**: View medical center information and services

## 🛠️ Technology Stack

### Backend
- **Node.js** with Express.js
- **PostgreSQL** database (via `pg`)
- **JWT** authentication
- **Multer** for file uploads
- **bcrypt** for password hashing

### Frontend
- **Angular 17** with TypeScript
- **Angular Material** for UI components
- **RxJS** for reactive programming
- **Angular Router** for navigation

## 📁 Project Structure

```
SwaggerAPI-FullStack_Doctor_Appointment/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── database.js
│   │   ├── controllers/
│   │   │   ├── adminController.js
│   │   │   ├── authController.js
│   │   │   ├── contentController.js
│   │   │   ├── doctorController.js
│   │   │   └── patientController.js
│   │   ├── middleware/
│   │   │   └── auth.js
│   │   ├── routes/
│   │   │   ├── adminRoutes.js
│   │   │   ├── authRoutes.js
│   │   │   ├── contentRoutes.js
│   │   │   ├── doctorRoutes.js
│   │   │   ├── patientRoutes.js
│   │   │   ├── publicRoutes.js
│   │   │   └── validateRoutes.js
│   │   └── server.js
│   └── database_postgres.sql
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── auth/
│   │   │   ├── core/
│   │   │   │   ├── models/
│   │   │   │   └── services/
│   │   │   ├── features/
│   │   │   │   ├── admin/
│   │   │   │   ├── doctor/
│   │   │   │   ├── guest/
│   │   │   │   ├── home/
│   │   │   │   └── patient/
│   │   │   ├── guards/
│   │   │   └── shared/
│   │   ├── main.ts
│   │   └── styles.css
│   └── angular.json
└── API_DOCUMENTATION.md
```

## 🚀 Quick Start

### Prerequisites
- Node.js (v16 or higher)
- PostgreSQL (v14 or higher)
- Angular CLI (v17)

### Backend Setup

1. **Navigate to backend directory**
   ```bash
   cd backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Configuration**
   Create `.env` file in `backend/src/`:
   ```env
   DB_HOST=127.0.0.1
   DB_PORT=5432
   DB_USER=postgres
   DB_PASSWORD=your_password
   DB_NAME=doctor_appointment
   JWT_SECRET=your_jwt_secret_key
   PORT=3000
   ```

4. **Database Setup** (creates the database, tables, default content and default users)
   ```bash
   node setup_database.js
   ```

5. **Start the server**
   ```bash
   npm start
   ```

### Frontend Setup

1. **Navigate to frontend directory**
   ```bash
   cd frontend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   ng serve
   ```

4. **Access the application**
   Open your browser and navigate to `http://localhost:4200`

## 👥 Default Users

### Administrator
- **Email**: `admin@example.com`
- **Password**: `admin123`
- **Access**: Full system administration

### Doctor
- **Email**: `doctor@example.com`
- **Password**: `doctor123`
- **Access**: Doctor dashboard and patient management

### Patient
- **Email**: `patient@example.com`
- **Password**: `patient123`
- **Access**: Patient portal and appointment booking

## 📊 Database Schema

### Core Tables
- **users**: User authentication and basic information
- **doctor**: Doctor profiles and professional details
- **patient**: Patient profiles and medical information
- **doctor_slot**: Available appointment slots
- **appointment**: Appointment bookings and status
- **user_session**: JWT token management

### Content Management Tables
- **homepage_content**: Website homepage sections
- **banners**: Promotional banners
- **legacy_items**: Service offerings
- **specialties**: Medical specialties
- **contact_info**: Contact information

## 🔐 Authentication

The system uses JWT (JSON Web Tokens) for authentication:

1. **Login**: POST `/api/login` with email and password
2. **Token**: Include `Authorization: Bearer <token>` in subsequent requests
3. **Logout**: POST `/api/logout` to invalidate token

## 📱 API Endpoints

### Authentication
- `POST /api/login` - User login
- `POST /api/register` - User registration
- `POST /api/logout` - User logout

### Admin Routes
- `GET /api/admin/patients` - Get all patients
- `GET /api/admin/doctors` - Get all doctors
- `GET /api/admin/appointments` - Get all appointments
- `PUT /api/admin/appointments/:id/status` - Update appointment status

### Doctor Routes
- `GET /api/doctor/profile/:userId` - Get doctor profile
- `GET /api/doctor/appointments/:userId` - Get doctor appointments
- `POST /api/doctor/slots` - Create appointment slot
- `PUT /api/doctor/appointments/:id/status` - Update appointment status

### Patient Routes
- `GET /api/patient/:patientId` - Get patient profile
- `POST /api/patient/appointments/book` - Book appointment
- `POST /api/patient/appointments/:id/cancel` - Cancel appointment
- `POST /api/patient/appointments/:id/reschedule` - Request reschedule

### Public Routes
- `GET /api/public/doctors` - Get all doctors (public)
- `GET /api/public/doctors/:id` - Get doctor details (public)
- `GET /api/public/available-slots` - Get available slots

### Content Management
- `GET /api/content/homepage` - Get homepage content
- `GET /api/content/banners` - Get all banners
- `PUT /api/content/homepage/:section` - Update homepage content

For complete API documentation, see [API_DOCUMENTATION.md](./API_DOCUMENTATION.md)

## 🎨 Features Overview

### Admin Dashboard
- **Patient Management**: View, edit, and manage patient accounts
- **Doctor Management**: Add new doctors, update profiles, manage schedules
- **Appointment Oversight**: Monitor all appointments, approve reschedule requests
- **System Reports**: View system statistics and performance metrics
- **Content Management**: Update website content, banners, and contact information

### Doctor Dashboard
- **Profile Management**: Update personal and professional information
- **Schedule Management**: Create and manage appointment slots
- **Patient Appointments**: View upcoming and past appointments
- **Patient Search**: Search and view patient information
- **Performance Metrics**: View appointment statistics and ratings

### Patient Portal
- **Profile Setup**: Complete medical history and personal information
- **Doctor Search**: Browse available doctors by specialty
- **Appointment Booking**: Book appointments with preferred doctors
- **Appointment Management**: View, cancel, and reschedule appointments
- **Medical Records**: Access and update medical history

### Guest Features
- **Doctor Directory**: Browse available doctors without registration
- **Appointment Booking**: Book appointments as a guest
- **Content Display**: View medical center information and services

## 🔧 Configuration

### Backend Configuration
- Database connection settings in `backend/src/config/database.js`
- JWT secret in environment variables
- File upload settings in route configurations
- CORS settings for frontend integration

### Frontend Configuration
- API base URL in `frontend/src/app/core/services/`
- Route guards for authentication
- Angular Material theme configuration
- Environment-specific settings

## 🧪 Testing

### Backend Testing
```bash
cd backend
npm test
```

### Frontend Testing
```bash
cd frontend
ng test
```

## 📝 Additional Documentation

- [API Documentation](./API_DOCUMENTATION.md) - Complete API reference
- [Admin Profile README](./ADMIN_PROFILE_README.md) - Admin profile management
- [Content Management README](./CONTENT_MANAGEMENT_README.md) - Content management system
- [Testing Documentation](./TESTING_DOCUMENTATION.md) - Testing guidelines

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Check the [API Documentation](./API_DOCUMENTATION.md)
- Review the [Testing Documentation](./TESTING_DOCUMENTATION.md)
- Create an issue in the repository

## 🔄 Version History

- **v1.0.0** - Initial release with core functionality
- **v1.1.0** - Added content management system
- **v1.2.0** - Enhanced appointment management
- **v1.3.0** - Improved user interface and performance

---

**Note**: This is a comprehensive doctor appointment management system designed for medical centers and clinics. The system supports multiple user roles with appropriate access controls and provides a complete solution for appointment scheduling and management. 