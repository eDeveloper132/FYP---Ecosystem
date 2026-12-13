<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;

class EmployeeController extends Controller
{
    /**
     * Get all employees
     * Admin only
     * 
     * GET /api/employees
     */
    public function index()
    {
        $employees = User::where('role', 'employee')
            ->select('id', 'name', 'email', 'department', 'phone', 'created_at')
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Employees retrieved successfully',
            'data' => [
                'employees' => $employees,
                'total' => $employees->count()
            ]
        ], 200);
    }

    /**
     * Get single employee details
     * Admin can view any employee, Employee can view only own profile
     * 
     * GET /api/employees/{id}
     */
    public function show(Request $request, $id)
    {
        // Find employee
        $employee = User::find($id);

        // Check if employee exists
        if (!$employee) {
            return response()->json([
                'success' => false,
                'message' => 'Employee not found'
            ], 404);
        }

        // Check permissions: Admin can view any, Employee can view only own
        if ($request->user()->role === 'employee' && $request->user()->id !== $employee->id) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You can only view your own profile.'
            ], 403);
        }

        return response()->json([
            'success' => true,
            'data' => [
                'employee' => [
                    'id' => $employee->id,
                    'name' => $employee->name,
                    'email' => $employee->email,
                    'role' => $employee->role,
                    'department' => $employee->department,
                    'phone' => $employee->phone,
                    'created_at' => $employee->created_at,
                ]
            ]
        ], 200);
    }

    /**
     * Update employee details
     * Admin can update any employee, Employee can update only own profile
     * 
     * PUT /api/employees/{id}
     */
    public function update(Request $request, $id)
    {
        // Find employee
        $employee = User::find($id);

        // Check if employee exists
        if (!$employee) {
            return response()->json([
                'success' => false,
                'message' => 'Employee not found'
            ], 404);
        }

        // Check permissions: Admin can update any, Employee can update only own
        if ($request->user()->role === 'employee' && $request->user()->id !== $employee->id) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You can only update your own profile.'
            ], 403);
        }

        // Validation rules
        $rules = [
            'name' => 'sometimes|string|max:255',
            'email' => 'sometimes|string|email|max:255|unique:users,email,' . $id,
            'department' => 'sometimes|nullable|string|max:100',
            'phone' => 'sometimes|nullable|string|max:20',
            'password' => 'sometimes|string|min:8|confirmed',
        ];

        // Employees cannot change their own role
        if ($request->user()->role === 'admin' && $request->user()->id !== $employee->id) {
            $rules['role'] = 'sometimes|in:admin,employee';
        }

        $validator = Validator::make($request->all(), $rules);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation errors',
                'errors' => $validator->errors()
            ], 422);
        }

        // Update employee data
        if ($request->has('name')) {
            $employee->name = $request->name;
        }

        if ($request->has('email')) {
            $employee->email = $request->email;
        }

        if ($request->has('department')) {
            $employee->department = $request->department;
        }

        if ($request->has('phone')) {
            $employee->phone = $request->phone;
        }

        if ($request->has('password')) {
            $employee->password = Hash::make($request->password);
        }

        // Only admin can change role (and not their own role)
        if ($request->has('role') && $request->user()->role === 'admin' && $request->user()->id !== $employee->id) {
            $employee->role = $request->role;
        }

        $employee->save();

        return response()->json([
            'success' => true,
            'message' => 'Employee updated successfully',
            'data' => [
                'employee' => [
                    'id' => $employee->id,
                    'name' => $employee->name,
                    'email' => $employee->email,
                    'role' => $employee->role,
                    'department' => $employee->department,
                    'phone' => $employee->phone,
                ]
            ]
        ], 200);
    }

    /**
     * Delete employee
     * Admin only
     * 
     * DELETE /api/employees/{id}
     */
    public function destroy(Request $request, $id)
    {
        // Find employee
        $employee = User::find($id);

        // Check if employee exists
        if (!$employee) {
            return response()->json([
                'success' => false,
                'message' => 'Employee not found'
            ], 404);
        }

        // Prevent admin from deleting themselves
        if ($request->user()->id === $employee->id) {
            return response()->json([
                'success' => false,
                'message' => 'You cannot delete your own account'
            ], 403);
        }

        // Store employee name for response
        $employeeName = $employee->name;

        // Delete employee
        $employee->delete();

        return response()->json([
            'success' => true,
            'message' => "Employee '{$employeeName}' deleted successfully"
        ], 200);
    }
}