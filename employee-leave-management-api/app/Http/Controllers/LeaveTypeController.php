<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\LeaveType;
use Illuminate\Support\Facades\Validator;

class LeaveTypeController extends Controller
{
    /**
     * Get all leave types (Public - for employees to see available types)
     * 
     * GET /api/leave-types
     */
    public function index()
    {
        $leaveTypes = LeaveType::select('id', 'name', 'days_allowed', 'description', 'created_at')
            ->orderBy('name', 'asc')
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Leave types retrieved successfully',
            'data' => [
                'leave_types' => $leaveTypes,
                'total' => $leaveTypes->count()
            ]
        ], 200);
    }

    /**
     * Get single leave type details
     * 
     * GET /api/leave-types/{id}
     */
    public function show($id)
    {
        $leaveType = LeaveType::find($id);

        if (!$leaveType) {
            return response()->json([
                'success' => false,
                'message' => 'Leave type not found'
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => [
                'leave_type' => $leaveType
            ]
        ], 200);
    }

    /**
     * Create new leave type (Admin only)
     * 
     * POST /api/leave-types
     */
    public function store(Request $request)
    {
        // Validation
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:100|unique:leave_types,name',
            'days_allowed' => 'required|integer|min:1|max:365',
            'description' => 'nullable|string|max:1000',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation errors',
                'errors' => $validator->errors()
            ], 422);
        }

        // Create leave type
        $leaveType = LeaveType::create([
            'name' => $request->name,
            'days_allowed' => $request->days_allowed,
            'description' => $request->description,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Leave type created successfully',
            'data' => [
                'leave_type' => $leaveType
            ]
        ], 201);
    }

    /**
     * Update leave type (Admin only)
     * 
     * PUT /api/leave-types/{id}
     */
    public function update(Request $request, $id)
    {
        // Find leave type
        $leaveType = LeaveType::find($id);

        if (!$leaveType) {
            return response()->json([
                'success' => false,
                'message' => 'Leave type not found'
            ], 404);
        }

        // Validation
        $validator = Validator::make($request->all(), [
            'name' => 'sometimes|string|max:100|unique:leave_types,name,' . $id,
            'days_allowed' => 'sometimes|integer|min:1|max:365',
            'description' => 'nullable|string|max:1000',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation errors',
                'errors' => $validator->errors()
            ], 422);
        }

        // Update fields
        if ($request->has('name')) {
            $leaveType->name = $request->name;
        }

        if ($request->has('days_allowed')) {
            $leaveType->days_allowed = $request->days_allowed;
        }

        if ($request->has('description')) {
            $leaveType->description = $request->description;
        }

        $leaveType->save();

        return response()->json([
            'success' => true,
            'message' => 'Leave type updated successfully',
            'data' => [
                'leave_type' => $leaveType
            ]
        ], 200);
    }

    /**
     * Delete leave type (Admin only)
     * 
     * DELETE /api/leave-types/{id}
     */
    public function destroy($id)
    {
        // Find leave type
        $leaveType = LeaveType::find($id);

        if (!$leaveType) {
            return response()->json([
                'success' => false,
                'message' => 'Leave type not found'
            ], 404);
        }

        // Check if leave type has associated leave requests
        $hasLeaveRequests = $leaveType->leaveRequests()->exists();

        if ($hasLeaveRequests) {
            return response()->json([
                'success' => false,
                'message' => 'Cannot delete leave type. There are existing leave requests associated with this type.'
            ], 409); // 409 Conflict
        }

        // Store name for response
        $leaveTypeName = $leaveType->name;

        // Delete leave type
        $leaveType->delete();

        return response()->json([
            'success' => true,
            'message' => "Leave type '{$leaveTypeName}' deleted successfully"
        ], 200);
    }
}