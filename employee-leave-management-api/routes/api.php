<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\EmployeeController;
use App\Http\Controllers\LeaveTypeController;
use App\Http\Controllers\LeaveRequestController;
use App\Http\Controllers\AdminController;
use App\Http\Controllers\ReportController;

/*
|--------------------------------------------------------------------------
| Public Routes (No authentication required)
|--------------------------------------------------------------------------
*/

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

// Public - anyone can view available leave types
Route::get('/leave-types', [LeaveTypeController::class, 'index']);
Route::get('/leave-types/{id}', [LeaveTypeController::class, 'show']);

/*
|--------------------------------------------------------------------------
| Protected Routes (Authentication required)
|--------------------------------------------------------------------------
*/

Route::middleware('auth:sanctum')->group(function () {
    // Auth routes
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);

    // Employee routes - accessible by both admin and employees
    Route::get('/employees/{id}', [EmployeeController::class, 'show']);
    Route::put('/employees/{id}', [EmployeeController::class, 'update']);

    // Leave Request routes - accessible by both admin and employees
    Route::get('/leave-requests', [LeaveRequestController::class, 'index']);
    Route::post('/leave-requests', [LeaveRequestController::class, 'store']);
    Route::get('/leave-requests/{id}', [LeaveRequestController::class, 'show']);
    Route::put('/leave-requests/{id}', [LeaveRequestController::class, 'update']);
    Route::delete('/leave-requests/{id}', [LeaveRequestController::class, 'destroy']);

    // Admin only routes
    Route::middleware('role:admin')->group(function () {
        // Employee management
        Route::get('/employees', [EmployeeController::class, 'index']);
        Route::delete('/employees/{id}', [EmployeeController::class, 'destroy']);

        // Leave type management
        Route::post('/leave-types', [LeaveTypeController::class, 'store']);
        Route::put('/leave-types/{id}', [LeaveTypeController::class, 'update']);
        Route::delete('/leave-types/{id}', [LeaveTypeController::class, 'destroy']);

        // Admin dashboard & reports
        Route::get('/admin/dashboard', [AdminController::class, 'dashboard']);
        Route::get('/admin/leave-requests/pending', [AdminController::class, 'pendingRequests']);
        Route::get('/admin/reports/employee/{id}', [AdminController::class, 'employeeLeaveHistory']);
        Route::get('/admin/reports/monthly', [AdminController::class, 'monthlyReport']);

        // Leave request approval
        Route::post('/admin/leave-requests/{id}/approve', [AdminController::class, 'approveLeaveRequest']);
        Route::post('/admin/leave-requests/{id}/reject', [AdminController::class, 'rejectLeaveRequest']);

        // Advanced Reports & Analytics
        Route::get('/reports/leave-balance-summary', [ReportController::class, 'leaveBalanceSummary']);
        Route::get('/reports/department-analytics', [ReportController::class, 'departmentAnalytics']);
        Route::get('/reports/leave-trends', [ReportController::class, 'leaveTrends']);
        Route::get('/reports/year-comparison', [ReportController::class, 'yearComparison']);
        Route::get('/reports/attendance-patterns', [ReportController::class, 'attendancePatterns']);
        Route::get('/reports/export-csv', [ReportController::class, 'exportCSV']);
        Route::get('/reports/advanced-search', [ReportController::class, 'advancedSearch']);
    });
});
