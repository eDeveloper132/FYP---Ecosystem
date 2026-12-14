# Employee Leave Management System - API Documentation

Complete API reference with request/response examples.

## Base URL
```
Development: http://127.0.0.1:8000/api
Production: https://your-domain.com/api
```

## Authentication

### Required Headers
```
Content-Type: application/json
Accept: application/json
Authorization: Bearer {token}  // For protected routes
```

---

## 1. Authentication Endpoints

### 1.1 Register User

Create new employee account.

**Endpoint:** `POST /api/register`  
**Access:** Public  

**Request Body:**
```json
{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "<your-strong-password>",
    "password_confirmation": "<your-strong-password>",
    "department": "IT",          // Optional
    "phone": "0771234567"         // Optional
}
```

**Success Response (201):**
```json
{
    "success": true,
    "message": "User registered successfully",
    "data": {
        "user": {
            "id": 5,
            "name": "John Doe",
            "email": "john@example.com",
            "role": "employee",
            "department": "IT",
            "phone": "0771234567"
        },
        "token": "1|abc123...",
        "token_type": "Bearer"
    }
}
```

**Validation Errors (422):**
```json
{
    "success": false,
    "message": "Validation errors",
    "errors": {
        "email": ["The email has already been taken."],
        "password": ["The password field confirmation does not match."]
    }
}
```

---

### 1.2 Login

Authenticate user and receive token.

**Endpoint:** `POST /api/login`  
**Access:** Public  

**Request Body:**
```json
{
    "email": "john@example.com",
    "password": "<your-strong-password>"
}
```

**Success Response (200):**
```json
{
    "success": true,
    "message": "Login successful",
    "data": {
        "user": {
            "id": 5,
            "name": "John Doe",
            "email": "john@example.com",
            "role": "employee",
            "department": "IT",
            "phone": "0771234567"
        },
        "token": "2|xyz789...",
        "token_type": "Bearer"
    }
}
```

**Invalid Credentials (401):**
```json
{
    "success": false,
    "message": "Invalid credentials"
}
```

---

### 1.3 Logout

Revoke current authentication token.

**Endpoint:** `POST /api/logout`  
**Access:** Protected  
**Authorization:** Bearer Token Required  

**Request Body:** Empty

**Success Response (200):**
```json
{
    "success": true,
    "message": "Logout successful"
}
```

---

### 1.4 Get Current User

Get authenticated user details.

**Endpoint:** `GET /api/me`  
**Access:** Protected  
**Authorization:** Bearer Token Required  

**Success Response (200):**
```json
{
    "success": true,
    "data": {
        "user": {
            "id": 5,
            "name": "John Doe",
            "email": "john@example.com",
            "role": "employee",
            "department": "IT",
            "phone": "0771234567",
            "created_at": "2025-10-31T10:00:00.000000Z"
        }
    }
}
```

---

## 2. Leave Request Endpoints

### 2.1 Create Leave Request

Employee applies for leave.

**Endpoint:** `POST /api/leave-requests`  
**Access:** Protected (Employee/Admin)  
**Authorization:** Bearer Token Required  

**Request Body:**
```json
{
    "leave_type_id": 1,
    "start_date": "2025-12-10",
    "end_date": "2025-12-15",
    "reason": "Family vacation planned for year-end holidays"
}
```

**Success Response (201):**
```json
{
    "success": true,
    "message": "Leave request submitted successfully",
    "data": {
        "leave_request": {
            "id": 10,
            "user_id": 5,
            "leave_type_id": 1,
            "start_date": "2025-12-10",
            "end_date": "2025-12-15",
            "total_days": 4,  // Auto-calculated (excludes weekends)
            "reason": "Family vacation planned for year-end holidays",
            "status": "pending",
            "created_at": "2025-11-01T10:00:00.000000Z"
        },
        "remaining_balance": 10  // Days left after this request
    }
}
```

**Validation Errors:**

*Overlapping dates (409):*
```json
{
    "success": false,
    "message": "You already have a leave request for these dates."
}
```

*Insufficient balance (422):*
```json
{
    "success": false,
    "message": "Insufficient leave balance. You have 3 days remaining for Annual Leave."
}
```

*Past date (422):*
```json
{
    "success": false,
    "message": "Validation errors",
    "errors": {
        "start_date": ["The start date field must be a date after or equal to today."]
    }
}
```

---

### 2.2 List Leave Requests

Get leave requests (admin sees all, employee sees own).

**Endpoint:** `GET /api/leave-requests`  
**Access:** Protected  
**Authorization:** Bearer Token Required  

**Query Parameters:**
- `status` (optional): pending, approved, rejected
- `leave_type_id` (optional): Filter by leave type
- `from_date` (optional): Start date filter
- `to_date` (optional): End date filter

**Example:** `GET /api/leave-requests?status=pending&leave_type_id=1`

**Success Response (200):**
```json
{
    "success": true,
    "message": "Leave requests retrieved successfully",
    "data": {
        "leave_requests": [
            {
                "id": 10,
                "user": {
                    "id": 5,
                    "name": "John Doe",
                    "email": "john@example.com",
                    "department": "IT"
                },
                "leave_type": {
                    "id": 1,
                    "name": "Annual Leave",
                    "days_allowed": 14
                },
                "start_date": "2025-12-10",
                "end_date": "2025-12-15",
                "total_days": 4,
                "status": "pending",
                "created_at": "2025-11-01T10:00:00.000000Z"
            }
        ],
        "total": 1
    }
}
```

---

### 2.3 Get Single Leave Request

View details of specific leave request.

**Endpoint:** `GET /api/leave-requests/{id}`  
**Access:** Protected (Owner or Admin)  
**Authorization:** Bearer Token Required  

**Success Response (200):**
```json
{
    "success": true,
    "data": {
        "leave_request": {
            "id": 10,
            "user": {
                "id": 5,
                "name": "John Doe",
                "email": "john@example.com",
                "department": "IT"
            },
            "leave_type": {
                "id": 1,
                "name": "Annual Leave",
                "days_allowed": 14
            },
            "start_date": "2025-12-10",
            "end_date": "2025-12-15",
            "total_days": 4,
            "reason": "Family vacation planned for year-end holidays",
            "status": "pending",
            "approved_by": null,
            "approved_at": null,
            "rejection_reason": null,
            "created_at": "2025-11-01T10:00:00.000000Z",
            "updated_at": "2025-11-01T10:00:00.000000Z"
        }
    }
}
```

**Not Found (404):**
```json
{
    "success": false,
    "message": "Leave request not found"
}
```

**Unauthorized (403):**
```json
{
    "success": false,
    "message": "Unauthorized. You can only view your own leave requests."
}
```

---

### 2.4 Update Leave Request

Update pending leave request (owner only).

**Endpoint:** `PUT /api/leave-requests/{id}`  
**Access:** Protected (Owner only, pending requests only)  
**Authorization:** Bearer Token Required  

**Request Body:**
```json
{
    "end_date": "2025-12-16",
    "reason": "Extended vacation - need one more day"
}
```

**Success Response (200):**
```json
{
    "success": true,
    "message": "Leave request updated successfully",
    "data": {
        "leave_request": {
            "id": 10,
            "end_date": "2025-12-16",
            "total_days": 5,  // Recalculated
            "reason": "Extended vacation - need one more day",
            "status": "pending"
        }
    }
}
```

**Cannot Update (403):**
```json
{
    "success": false,
    "message": "Cannot update leave request. Current status: approved"
}
```

---

### 2.5 Delete Leave Request

Delete pending leave request (owner only).

**Endpoint:** `DELETE /api/leave-requests/{id}`  
**Access:** Protected (Owner only, pending requests only)  
**Authorization:** Bearer Token Required  

**Success Response (200):**
```json
{
    "success": true,
    "message": "Leave request deleted successfully"
}
```

---

## 3. Admin Endpoints

### 3.1 Dashboard Statistics

Get admin dashboard summary.

**Endpoint:** `GET /api/admin/dashboard`  
**Access:** Admin Only  
**Authorization:** Bearer Token Required  

**Success Response (200):**
```json
{
    "success": true,
    "data": {
        "summary": {
            "total_employees": 10,
            "total_leave_requests": 50,
            "pending_requests": 5,
            "approved_requests": 40,
            "rejected_requests": 5
        },
        "current_month": {
            "total_requests": 8,
            "approved_requests": 6,
            "month": "November 2025"
        },
        "recent_requests": [
            // Last 10 leave requests
        ]
    }
}
```

---

### 3.2 Approve Leave Request

Approve pending leave request.

**Endpoint:** `POST /api/admin/leave-requests/{id}/approve`  
**Access:** Admin Only  
**Authorization:** Bearer Token Required  
**Request Body:** Empty

**Success Response (200):**
```json
{
    "success": true,
    "message": "Leave request approved successfully",
    "data": {
        "leave_request": {
            "id": 10,
            "status": "approved",
            "approved_by": 1,
            "approved_at": "2025-11-01T14:00:00.000000Z",
            "approver": {
                "id": 1,
                "name": "Admin User"
            }
        }
    }
}
```

**Already Processed (403):**
```json
{
    "success": false,
    "message": "Cannot approve. Leave request is already approved."
}
```

---

### 3.3 Reject Leave Request

Reject pending leave request with reason.

**Endpoint:** `POST /api/admin/leave-requests/{id}/reject`  
**Access:** Admin Only  
**Authorization:** Bearer Token Required  

**Request Body:**
```json
{
    "rejection_reason": "Department is short-staffed during this period. Please reschedule for next month."
}

{
    "success": true,
    "message": "Leave request rejected successfully",
    "data": {
        "leave_request": {
            "id": 10,
            "status": "rejected",
            "approved_by": 1,
            "approved_at": "2025-11-01T14:00:00.000000Z",
            "rejection_reason": "Department is short-staffed during this period. Please reschedule for next month.",
            "approver": {
                "id": 1,
                "name": "Admin User"
            }
        }
    }
}

**Success Response (200):**
```json
{
    "success": true,
    "message": "Leave request rejected successfully",
    "data": {
        "leave_request": {
            "id": 10,
            "status": "rejected",
            "approved_by": 1,
            "approved_at": "2025-11-01T14:00:00.000000Z",
            "rejection_reason": "Department is short-staffed during this period. Please reschedule for next month.",
            "approver": {
                "id": 1,
                "name": "Admin User"
            }
        }
    }
}

**Validation Errors (422):**
```json
{
    "success": false,
    "message": "Validation errors",
    "errors": {
        "rejection_reason": ["The rejection reason field is required."]
    }
}

4. Report Endpoints
4.1 Leave Balance Summary
Company-wide leave balance report.
Endpoint: GET /api/reports/leave-balance-summary
Access: Admin Only
Authorization: Bearer Token Required
Query Parameters:

year (optional, default: current year): Filter by year

Example: GET /api/reports/leave-balance-summary?year=2025

Success Response (200):
```json
{
    "success": true,
    "data": {
        "year": 2025,
        "employees": [
            {
                "employee_id": 5,
                "employee_name": "John Doe",
                "department": "IT",
                "leave_types": [
                    {
                        "leave_type": "Annual Leave",
                        "allowed": 14,
                        "used": 4,
                        "pending": 0,
                        "available": 10
                    },
                    {
                        "leave_type": "Sick Leave",
                        "allowed": 7,
                        "used": 0,
                        "pending": 0,
                        "available": 7
                    }
                ]
            }
        ],
        "total_employees": 1
    }
}

4.2 Department Analytics
Department-wise leave statistics.
Endpoint: GET /api/reports/department-analytics
Access: Admin Only
Authorization: Bearer Token Required
Query Parameters:

year (optional, default: current year)
month (optional, 1-12): Filter by specific month

Example: GET /api/reports/department-analytics?year=2025&month=11

Success Response (200):
```json
{
    "success": true,
    "data": {
        "period": {
            "year": 2025,
            "month": "November"
        },
        "departments": [
            {
                "department": "IT",
                "total_requests": 5,
                "approved": 4,
                "rejected": 0,
                "pending": 1,
                "total_days_approved": 12,
                "average_days_per_request": 3.0,
                "most_common_leave_type": "Annual Leave"
            },
            {
                "department": "HR",
                "total_requests": 3,
                "approved": 2,
                "rejected": 1,
                "pending": 0,
                "total_days_approved": 6,
                "average_days_per_request": 3.0,
                "most_common_leave_type": "Sick Leave"
            }
        ],
        "total_departments": 2
    }
}

4.3 Export CSV
Export leave data in CSV format.
Endpoint: GET /api/reports/export-csv
Access: Admin Only
Authorization: Bearer Token Required
Query Parameters:

year (optional, default: current year)
status (optional): approved, rejected, pending

Example: GET /api/reports/export-csv?year=2025&status=approved

Success Response (200):
```json
{
    "success": true,
    "data": {
        "filename": "leave_requests_2025.csv",
        "csv_content": "ID,Employee Name,Email,Department,Leave Type,Start Date,End Date,Total Days,Reason,Status,Approved By,Approved Date,Rejection Reason,Created Date\n10,John Doe,john@example.com,IT,Annual Leave,2025-12-10,2025-12-15,4,\"Family vacation\",APPROVED,Admin User,2025-11-01 14:00:00,N/A,2025-11-01 10:00:00\n",
        "total_records": 1,
        "year": 2025,
        "status_filter": "approved"
    }
}


Success Response (200):
```json
{
    "success": true,
    "data": {
        "leave_requests": [
            {
                "id": 10,
                "user": {
                    "id": 5,
                    "name": "John Doe",
                    "department": "IT"
                },
                "leave_type": {
                    "name": "Annual Leave"
                },
                "start_date": "2025-12-10",
                "end_date": "2025-12-15",
                "total_days": 4,
                "status": "approved"
            }
        ],
        "pagination": {
            "total": 1,
            "per_page": 10,
            "current_page": 1,
            "last_page": 1,
            "from": 1,
            "to": 1
        },
        "filters_applied": {
            "department": "IT",
            "status": "approved",
            "from_date": "2025-11-01",
            "to_date": "2025-11-30"
        }
    }
}

Error Handling
All error responses follow consistent format:

Validation Error (422)
```json
{
    "success": false,
    "message": "Validation errors",
    "errors": {
        "field_name": ["Error message 1", "Error message 2"]
    }
}

Unauthorized (401)
```json
{
    "success": false,
    "message": "Unauthenticated"
}

Forbidden (403)
```json
{
    "success": false,
    "message": "Unauthorized. This action requires admin role."
}

Not Found (404)
```json
{
    "success": false,
    "message": "Resource not found"
}

Conflict (409)
```json
{
    "success": false,
    "message": "Conflict description (e.g., overlapping dates)"
}

Server Error (500)
```json
{
    "success": false,
    "message": "Internal server error"
}

Rate Limiting

Authentication endpoints: 5 requests per minute
Other endpoints: 60 requests per minute

Exceeded rate limit returns 429 Too Many Requests.

Pagination
Paginated endpoints return:
```json
{
    "data": [...],
    "pagination": {
        "total": 100,
        "per_page": 15,
        "current_page": 1,
        "last_page": 7,
        "from": 1,
        "to": 15
    }
}
````

**Navigation:**
- `?page=2` - Next page
- `?page=7` - Last page
- `?per_page=25` - Custom page size

---

## Best Practices

### 1. Authentication
Always include Bearer token in protected endpoints:
````
Authorization: Bearer 1|abc123...

2. Date Format
Use ISO 8601 format: YYYY-MM-DD
```json
{
    "start_date": "2025-12-10"
}

3. Error Handling
Always check success field in response:
```json
if (response.success) {
    // Handle success
} else {
    // Handle error
    console.error(response.message);
}
````

### 4. Token Storage
- Store token securely (localStorage/sessionStorage)
- Include in all protected requests
- Refresh on 401 errors (re-login)

### 5. Validation
Always validate on client-side before API call to reduce server load.

---

## Support

For API issues or questions:
- Check logs: `storage/logs/laravel.log`
- Review error messages
- Contact: your.email@example.com

---

**Last Updated:** November 2025  
**API Version:** 1.0.0
````

**Save**

---

## Step 3: Postman Collection Export

### 3.1 - Create Postman Collection JSON

Project root එකේ `postman_collection.json` file එකක් create කරන්න.

---

### 3.2 - Basic Postman Collection Structure
````json
{
  "info": {
    "name": "Employee Leave Management API",
    "description": "Complete API collection for Employee Leave Management System",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "Authentication",
      "item": [
        {
          "name": "Register User",
          "request": {
            "method": "POST",
            "header": [
              {
                "key": "Content-Type",
                "value": "application/json"
              }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n    \"name\": \"John Doe\",\n    \"email\": \"john@example.com\",\n    \"password\": \"<your-strong-password>\",\n    \"password_confirmation\": \"<your-strong-password>\",\n    \"department\": \"IT\",\n    \"phone\": \"0771234567\"\n}"
            },
            "url": {
              "raw": "{{base_url}}/register",
              "host": ["{{base_url}}"],
              "path": ["register"]
            }
          }
        },
        {
          "name": "Login",
          "request": {
            "method": "POST",
            "header": [
              {
                "key": "Content-Type",
                "value": "application/json"
              }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n    \"email\": \"admin@example.com\",\n    \"password\": \"<your-strong-password>\"\n}"
            },
            "url": {
              "raw": "{{base_url}}/login",
              "host": ["{{base_url}}"],
              "path": ["login"]
            }
          }
        }
      ]
    },
    {
      "name": "Leave Requests",
      "item": [
        {
          "name": "Create Leave Request",
          "request": {
            "method": "POST",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{token}}"
              },
              {
                "key": "Content-Type",
                "value": "application/json"
              }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n    \"leave_type_id\": 1,\n    \"start_date\": \"2025-12-10\",\n    \"end_date\": \"2025-12-15\",\n    \"reason\": \"Family vacation\"\n}"
            },
            "url": {
              "raw": "{{base_url}}/leave-requests",
              "host": ["{{base_url}}"],
              "path": ["leave-requests"]
            }
          }
        }
      ]
    }
  ],
  "variable": [
    {
      "key": "base_url",
      "value": "http://127.0.0.1:8000/api"
    },
    {
      "key": "token",
      "value": "your-token-here"
    }
  ]
}
````

**Save**

---

## Step 4: Installation Guide (INSTALL.md)

### 4.1 - Create INSTALL.md File
````markdown
# Installation Guide - Employee Leave Management System

Step-by-step installation instructions for all platforms.

## Prerequisites Check

Before starting, verify you have:
```bash
# Check PHP version (must be 8.1+)
php -v

# Check Composer
composer --version

# Check PostgreSQL
psql --version

# Check Git
git --version
```

---

## Windows Installation

### Step 1: Install Prerequisites

1. **PHP 8.1+**
   - Download: https://windows.php.net/download/
   - Extract to `C:\php`
   - Add to PATH: `C:\php`

2. **Composer**
   - Download: https://getcomposer.org/Composer-Setup.exe
   - Run installer

3. **PostgreSQL 15+**
   - Download: https://www.postgresql.org/download/windows/
   - Run installer
   - Remember password for 'postgres' user

### Step 2: Clone & Setup
```cmd
# Navigate to projects folder
cd C:\projects

# Clone repository
git clone https://github.com/yourusername/employee-leave-management.git
cd employee-leave-management

# Install dependencies
composer install

# Copy environment file
copy .env.example .env

# Generate app key
php artisan key:generate
```

### Step 3: Configure Environment

Edit `.env` file:
```env
DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=employee_leave_db
DB_USERNAME=postgres
DB_PASSWORD=your_postgres_password
```

### Step 4: Database Setup
```cmd
# Open PostgreSQL command line
psql -U postgres

# Create database
CREATE DATABASE employee_leave_db;

# Exit PostgreSQL
\q

# Run migrations
php artisan migrate

# Seed database (optional)
php artisan db:seed
```

### Step 5: Run Server
```cmd
php artisan serve
```

Visit: http://127.0.0.1:8000

---

## macOS Installation

### Step 1: Install Prerequisites
```bash
# Install Homebrew (if not installed)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install PHP
brew install php@8.1

# Install Composer
brew install composer

# Install PostgreSQL
brew install postgresql@15
brew services start postgresql@15
```

### Step 2: Clone & Setup
```bash
# Clone repository
cd ~/projects
git clone https://github.com/yourusername/employee-leave-management.git
cd employee-leave-management

# Install dependencies
composer install

# Copy environment file
cp .env.example .env

# Generate app key
php artisan key:generate
```

### Step 3: Database Setup
```bash
# Create database
createdb employee_leave_db

# Run migrations
php artisan migrate

# Seed database
php artisan db:seed
```

### Step 4: Run Server
```bash
php artisan serve
```

---

## Ubuntu/Linux Installation

### Step 1: Install Prerequisites
```bash
# Update packages
sudo apt update

# Install PHP and extensions
sudo apt install php8.1 php8.1-cli php8.1-common php8.1-pgsql php8.1-curl php8.1-mbstring php8.1-xml php8.1-zip

# Install Composer
curl -sS https://getcomposer.org/installer | php
sudo mv composer.phar /usr/local/bin/composer

# Install PostgreSQL
sudo apt install postgresql postgresql-contrib

# Start PostgreSQL
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

### Step 2: Clone & Setup
```bash
cd ~/projects
git clone https://github.com/yourusername/employee-leave-management.git
cd employee-leave-management

composer install

cp .env.example .env

php artisan key:generate
```

### Step 3: Database Setup
```bash
# Switch to postgres user
sudo -u postgres psql

# Create database
CREATE DATABASE employee_leave_db;

# Create user (optional)
CREATE USER leave_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE employee_leave_db TO leave_user;

# Exit
\q

# Run migrations
php artisan migrate

# Seed database
php artisan db:seed
```

### Step 4: Run Server
```bash
php artisan serve
```

---

## Docker Installation (Optional)

### Dockerfile
```dockerfile
FROM php:8.1-fpm

# Install dependencies
RUN apt-get update && apt-get install -y \
    git \
    curl \
    libpq-dev \
    zip \
    unzip

# Install PHP extensions
RUN docker-php-ext-install pdo pdo_pgsql

# Install Composer
COPY --from=composer:latest /usr/bin/composer /usr/bin/composer

# Set working directory
WORKDIR /var/www

# Copy application
COPY . .

# Install dependencies
RUN composer install

# Expose port
EXPOSE 8000

CMD ["php", "artisan", "serve", "--host=0.0.0.0"]
```

### docker-compose.yml
```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "8000:8000"
    depends_on:
      - db
    environment:
      - DB_HOST=db
      - DB_DATABASE=employee_leave_db
      - DB_USERNAME=postgres
      - DB_PASSWORD=secret

  db:
    image: postgres:15
    environment:
      POSTGRES_DB: employee_leave_db
      POSTGRES_PASSWORD: secret
    ports:
      - "5432:5432"
```

**Run:**
```bash
docker-compose up -d
```

---

## Troubleshooting Installation

### Issue: Composer install fails
```bash
# Clear composer cache
composer clear-cache

# Try again
composer install --no-scripts
```

### Issue: Database connection fails
```bash
# Check PostgreSQL is running
# Windows:
services.msc (look for postgresql)

# Mac/Linux:
sudo systemctl status postgresql
```

### Issue: Migration fails
```bash
# Drop and recreate database
php artisan migrate:fresh

# With seeding
php artisan migrate:fresh --seed
```

### Issue: Permission denied (Linux)
```bash
# Fix permissions
chmod -R 775 storage bootstrap/cache
chown -R www-data:www-data storage bootstrap/cache
```

---

## Verification

Test installation:
```bash
# Check routes
php artisan route:list

# Test database connection
php artisan migrate:status

# Run test server
php artisan serve
```

Visit http://127.0.0.1:8000 - should see Laravel welcome page.

Test API: http://127.0.0.1:8000/api/leave-types

---

## Next Steps

1. Configure mail settings (`.env`)
2. Test API with Postman
3. Review API documentation
4. Set up frontend (if applicable)

---

For support: your.email@example.com
````

**Save**

---
