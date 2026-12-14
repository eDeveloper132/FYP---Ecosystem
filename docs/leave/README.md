# Employee Leave Management System - Backend API

[![Laravel](https://img.shields.io/badge/Laravel-12.x-red?style=flat-square&logo=laravel)](https://laravel.com)
[![PHP](https://img.shields.io/badge/PHP-8.1+-blue?style=flat-square&logo=php)](https://php.net)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15+-blue?style=flat-square&logo=postgresql)](https://www.postgresql.org)
[![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)

> A comprehensive RESTful API backend for managing employee leave requests, built with Laravel 12 and PostgreSQL.

![Project Banner](https://via.placeholder.com/800x200/4F46E5/FFFFFF?text=Employee+Leave+Management+System)

## 🌟 Live Demo

**API Base URL:** `Coming Soon`

**Postman Collection:** [Download](postman_collection.json)

## 📸 Screenshots

### Dashboard
![Dashboard](https://via.placeholder.com/600x400/4F46E5/FFFFFF?text=Admin+Dashboard)

### Leave Request
![Leave Request](https://via.placeholder.com/600x400/10b981/FFFFFF?text=Leave+Request+Management)


# Employee Leave Management System - Backend API

A comprehensive RESTful API backend for managing employee leave requests, built with Laravel 12 and PostgreSQL.

![Laravel](https://img.shields.io/badge/Laravel-12.x-red?style=flat-square&logo=laravel)
![PHP](https://img.shields.io/badge/PHP-8.1+-blue?style=flat-square&logo=php)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15+-blue?style=flat-square&logo=postgresql)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

## 📋 Table of Contents

- [Features](#features)
- [Technology Stack](#technology-stack)
- [System Requirements](#system-requirements)
- [Installation](#installation)
- [Configuration](#configuration)
- [Database Setup](#database-setup)
- [Running the Application](#running-the-application)
- [API Documentation](#api-documentation)
- [Testing](#testing)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [License](#license)

---

## ✨ Features

### Core Functionality
- ✅ **User Authentication** - JWT-based authentication via Laravel Sanctum
- ✅ **Role-Based Access Control** - Admin and Employee roles with different permissions
- ✅ **Employee Management** - Complete CRUD operations for employee records
- ✅ **Leave Type Management** - Configure different types of leave (Annual, Sick, Casual, etc.)
- ✅ **Leave Request System** - Employees can apply for leave with automatic validations
- ✅ **Admin Approval Workflow** - Approve/reject leave requests with reasons
- ✅ **Email Notifications** - Automatic emails for request submissions and status changes
- ✅ **Leave Balance Tracking** - Real-time leave balance calculations per employee
- ✅ **Overlap Detection** - Prevent conflicting leave requests
- ✅ **Working Days Calculation** - Automatic calculation excluding weekends

### Advanced Features
- 📊 **Comprehensive Reports** - Leave balance summaries, department analytics
- 📈 **Trend Analysis** - Monthly/yearly leave patterns and insights
- 🔍 **Advanced Search** - Multi-filter search with pagination
- 📥 **CSV Export** - Export leave data for external analysis
- 📧 **Email System** - Professional email templates for all notifications
- 🎯 **Attendance Patterns** - Employee leave usage pattern analysis

---

## 🛠️ Technology Stack

### Backend Framework
- **Laravel 12.x** - PHP framework
- **PHP 8.1+** - Server-side scripting
- **Composer** - Dependency management

### Database
- **PostgreSQL 15+** - Primary database
- **Eloquent ORM** - Database abstraction layer

### Authentication
- **Laravel Sanctum** - API authentication
- **JWT Tokens** - Stateless authentication

### Email
- **Laravel Mail** - Email sending
- **Mailtrap** - Email testing (development)

### Additional Libraries
- **Carbon** - Date/time manipulation
- **Blade Templates** - Email templates

---

## 💻 System Requirements

- PHP >= 8.1
- Composer >= 2.0
- PostgreSQL >= 15.0
- Node.js & NPM (optional, for frontend)
- Git

### Recommended System Specs
- RAM: 4GB minimum
- Storage: 500MB free space
- OS: Windows 10/11, macOS 10.15+, Ubuntu 20.04+

---

## 📦 Installation

### Step 1: Clone Repository
```bash
git clone https://github.com/yourusername/employee-leave-management.git
cd employee-leave-management
```

### Step 2: Install Dependencies
```bash
composer install
```

### Step 3: Environment Setup
```bash
cp .env.example .env
```

Edit `.env` file with your configuration:
```env
APP_NAME="Employee Leave Management"
APP_ENV=local
APP_DEBUG=true
APP_URL=http://localhost:8000

DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=employee_leave_db
DB_USERNAME=postgres
DB_PASSWORD=your_password

MAIL_MAILER=smtp
MAIL_HOST=sandbox.smtp.mailtrap.io
MAIL_PORT=2525
MAIL_USERNAME=your_mailtrap_username
MAIL_PASSWORD=your_mailtrap_password
MAIL_FROM_ADDRESS="noreply@employeeleave.com"
```

### Step 4: Generate Application Key
```bash
php artisan key:generate
```

### Step 5: Run Migrations
```bash
php artisan migrate
```

### Step 6: Seed Database (Optional)
```bash
php artisan db:seed
```

This creates:
- 1 Admin user (`admin@example.com`, password set via `SEED_DEFAULT_PASSWORD` in local dev)
- 3 Sample employees
- 4 Leave types (Annual, Sick, Casual, Maternity)

---

## ⚙️ Configuration

### Database Configuration

Create PostgreSQL database:
```sql
CREATE DATABASE employee_leave_db;
```

### Mail Configuration

For development, use Mailtrap:
1. Sign up at https://mailtrap.io
2. Get SMTP credentials
3. Update `.env` file

For production, use real SMTP (Gmail, SendGrid, AWS SES):
```env
MAIL_MAILER=smtp
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=your-email@gmail.com
MAIL_PASSWORD=your-app-password
MAIL_ENCRYPTION=tls
```

### CORS Configuration

Edit `config/cors.php` for frontend integration:
```php
'allowed_origins' => ['http://localhost:3000'], // Your frontend URL
'supports_credentials' => true,
```

---

## 🚀 Running the Application

### Development Server
```bash
php artisan serve
```

Application runs at: `http://127.0.0.1:8000`

### Clear Cache (if needed)
```bash
php artisan config:clear
php artisan cache:clear
php artisan route:clear
php artisan view:clear
```

### Check Routes
```bash
php artisan route:list
```

---

## 📚 API Documentation

### Base URL
```
http://127.0.0.1:8000/api
```

### Authentication

All protected endpoints require Bearer token in Authorization header:
```
Authorization: Bearer {your-token-here}
```

### Endpoints Overview

#### Authentication (Public)
```
POST   /api/register           - Register new employee
POST   /api/login              - Login user
POST   /api/logout             - Logout (Protected)
GET    /api/me                 - Get current user (Protected)
```

#### Employee Management (Protected)
```
GET    /api/employees          - List all employees (Admin)
GET    /api/employees/{id}     - Get employee details
PUT    /api/employees/{id}     - Update employee
DELETE /api/employees/{id}     - Delete employee (Admin)
```

#### Leave Types (Mixed Access)
```
GET    /api/leave-types        - List all types (Public)
GET    /api/leave-types/{id}   - Get type details (Public)
POST   /api/leave-types        - Create type (Admin)
PUT    /api/leave-types/{id}   - Update type (Admin)
DELETE /api/leave-types/{id}   - Delete type (Admin)
```

#### Leave Requests (Protected)
```
GET    /api/leave-requests              - List requests
POST   /api/leave-requests              - Create request
GET    /api/leave-requests/{id}         - Get request details
PUT    /api/leave-requests/{id}         - Update request
DELETE /api/leave-requests/{id}         - Delete request
```

#### Admin Dashboard (Admin Only)
```
GET    /api/admin/dashboard                      - Dashboard stats
GET    /api/admin/leave-requests/pending         - Pending requests
POST   /api/admin/leave-requests/{id}/approve    - Approve request
POST   /api/admin/leave-requests/{id}/reject     - Reject request
GET    /api/admin/reports/employee/{id}          - Employee history
GET    /api/admin/reports/monthly                - Monthly report
```

#### Reports & Analytics (Admin Only)
```
GET    /api/reports/leave-balance-summary    - Balance summary
GET    /api/reports/department-analytics     - Department stats
GET    /api/reports/leave-trends             - Trend analysis
GET    /api/reports/year-comparison          - YoY comparison
GET    /api/reports/attendance-patterns      - Usage patterns
GET    /api/reports/export-csv               - Export CSV
GET    /api/reports/advanced-search          - Advanced search
```

### Sample API Calls

#### Register User
```bash
POST /api/register
Content-Type: application/json

{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "<your-strong-password>",
    "password_confirmation": "<your-strong-password>",
    "department": "IT",
    "phone": "0771234567"
}
```

#### Login
```bash
POST /api/login
Content-Type: application/json

{
    "email": "john@example.com",
    "password": "<your-strong-password>"
}
```

#### Create Leave Request
```bash
POST /api/leave-requests
Authorization: Bearer {token}
Content-Type: application/json

{
    "leave_type_id": 1,
    "start_date": "2025-12-10",
    "end_date": "2025-12-15",
    "reason": "Family vacation"
}
```

### Response Format

All API responses follow this structure:

**Success Response:**
```json
{
    "success": true,
    "message": "Operation successful",
    "data": {
        // Response data here
    }
}
```

**Error Response:**
```json
{
    "success": false,
    "message": "Error description",
    "errors": {
        // Validation errors (if applicable)
    }
}
```

### HTTP Status Codes

- `200 OK` - Successful GET/PUT/DELETE
- `201 Created` - Successful POST (resource created)
- `401 Unauthorized` - Authentication required/failed
- `403 Forbidden` - Insufficient permissions
- `404 Not Found` - Resource not found
- `409 Conflict` - Conflict (e.g., overlapping dates)
- `422 Unprocessable Entity` - Validation failed

---

## 🧪 Testing

### Manual Testing

Use Postman or similar API client.

**Import Postman Collection:**
- File: `postman_collection.json` (included in project)
- Import to Postman
- Set environment variables (base_url, token)

### Test Scenarios Covered

✅ User registration with validation
✅ Login with correct/incorrect credentials
✅ JWT token generation and validation
✅ Role-based access control
✅ Leave request creation with business rules
✅ Overlap detection
✅ Leave balance validation
✅ Working days calculation (weekend exclusion)
✅ Email notifications (Mailtrap)
✅ Admin approval/rejection workflow
✅ CSV export functionality
✅ Advanced search with multiple filters
✅ Report generation

### Test Users (Local Dev Seeding Only — Password via `SEED_DEFAULT_PASSWORD`)

**Admin:**
- Email: `admin@example.com`

**Employees:**
- `kasun@example.com`
- `nimal@example.com`
- `saman@example.com`

---

## 🚢 Deployment

### Production Checklist

- [ ] Update `.env` with production values
- [ ] Set `APP_DEBUG=false`
- [ ] Set `APP_ENV=production`
- [ ] Configure production database
- [ ] Set up real SMTP email service
- [ ] Configure proper CORS origins
- [ ] Set up SSL certificate
- [ ] Configure queue workers for emails
- [ ] Set up daily backups
- [ ] Configure logging
- [ ] Set up monitoring

### Deployment Steps

#### 1. Server Requirements
- Ubuntu 22.04 LTS (recommended)
- Nginx or Apache
- PHP 8.1+ with extensions
- PostgreSQL 15+
- Composer
- Supervisor (for queues)

#### 2. Deploy Code
```bash
cd /var/www
git clone your-repo.git
cd your-project
composer install --optimize-autoloader --no-dev
```

#### 3. Configure Environment
```bash
cp .env.example .env
# Edit .env with production values
php artisan key:generate
```

#### 4. Set Permissions
```bash
chown -R www-data:www-data storage bootstrap/cache
chmod -R 775 storage bootstrap/cache
```

#### 5. Run Migrations
```bash
php artisan migrate --force
```

#### 6. Optimize for Production
```bash
php artisan config:cache
php artisan route:cache
php artisan view:cache
```

#### 7. Set Up Queue Worker (Optional)
```bash
php artisan queue:work --daemon
```

Use Supervisor to keep queue worker running.

### Nginx Configuration Example
```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /var/www/your-project/public;

    add_header X-Frame-Options "SAMEORIGIN";
    add_header X-Content-Type-Options "nosniff";

    index index.php;

    charset utf-8;

    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }

    location = /favicon.ico { access_log off; log_not_found off; }
    location = /robots.txt  { access_log off; log_not_found off; }

    error_page 404 /index.php;

    location ~ \.php$ {
        fastcgi_pass unix:/var/run/php/php8.1-fpm.sock;
        fastcgi_param SCRIPT_FILENAME $realpath_root$fastcgi_script_name;
        include fastcgi_params;
    }

    location ~ /\.(?!well-known).* {
        deny all;
    }
}
```

---

## 🔧 Troubleshooting

### Common Issues

#### 1. Database Connection Failed
**Error:** `SQLSTATE[08006] connection failed`

**Solution:**
- Check PostgreSQL is running
- Verify database credentials in `.env`
- Ensure database exists: `CREATE DATABASE employee_leave_db;`

#### 2. Token Mismatch
**Error:** `Unauthenticated`

**Solution:**
- Regenerate token by logging in again
- Check Authorization header format: `Bearer {token}`
- Clear config cache: `php artisan config:clear`

#### 3. Email Not Sending
**Error:** `Failed to send email`

**Solution:**
- Verify Mailtrap/SMTP credentials
- Check internet connection
- Review Laravel logs: `storage/logs/laravel.log`

#### 4. CORS Errors (Frontend Integration)
**Error:** `Access-Control-Allow-Origin`

**Solution:**
- Update `config/cors.php`
- Add frontend URL to `allowed_origins`
- Clear config cache

#### 5. Route Not Found
**Error:** `404 Not Found`

**Solution:**
- Check route exists: `php artisan route:list`
- Clear route cache: `php artisan route:clear`
- Verify API prefix in URL

### Debug Mode

Enable debug mode in `.env`:
```env
APP_DEBUG=true
```

Check logs:
```bash
tail -f storage/logs/laravel.log
```

---

## 📖 Additional Documentation

### Code Structure
```
employee-leave-management/
├── app/
│   ├── Http/
│   │   ├── Controllers/          # API Controllers
│   │   ├── Middleware/           # Custom Middleware
│   │   └── Requests/             # Form Requests
│   ├── Mail/                     # Email Classes
│   ├── Models/                   # Eloquent Models
│   └── Helpers/                  # Helper Functions
├── config/                       # Configuration Files
├── database/
│   ├── migrations/               # Database Migrations
│   └── seeders/                  # Database Seeders
├── resources/
│   └── views/
│       └── emails/               # Email Templates
├── routes/
│   └── api.php                   # API Routes
└── storage/
    └── logs/                     # Application Logs
```

### Key Files

- `routes/api.php` - API route definitions
- `app/Http/Controllers/` - Business logic
- `app/Models/` - Database models
- `database/migrations/` - Database schema
- `.env` - Environment configuration

---

## 🤝 Contributing

Contributions are welcome! Please follow these guidelines:

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

### Coding Standards

- Follow PSR-12 coding standards
- Write meaningful commit messages
- Add comments for complex logic
- Update documentation for new features

---

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

---

## 👨‍💻 Author

**Your Name**
- GitHub: [@yourusername](https://github.com/yourusername)
- Email: your.email@example.com

---

## 🙏 Acknowledgments

- Laravel Framework
- PostgreSQL Database
- Mailtrap Email Testing
- All contributors and testers

---

## 📞 Support

For support, email your.email@example.com or create an issue in the repository.

---

## 🎯 Project Status

**Current Version:** 1.0.0  
**Status:** Production Ready ✅  
**Last Updated:** November 2025

---

**⭐ If you find this project useful, please consider giving it a star on GitHub!**