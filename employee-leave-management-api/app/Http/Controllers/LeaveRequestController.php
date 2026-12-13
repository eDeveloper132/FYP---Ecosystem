<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\LeaveRequest;
use App\Models\LeaveType;
use App\Helpers\DateHelper;
use Illuminate\Support\Facades\Validator;
use Carbon\Carbon;
use Illuminate\Support\Facades\Mail;
use App\Mail\LeaveRequestSubmitted;
use Illuminate\Support\Facades\Log;

class LeaveRequestController extends Controller
{
    /**
     * Get all leave requests
     * Admin: all requests, Employee: only own requests
     * 
     * GET /api/leave-requests
     */
    public function index(Request $request)
    {
        $user = $request->user();

        // Build query
        $query = LeaveRequest::with(['user:id,name,email,department', 'leaveType:id,name,days_allowed']);

        // If employee, show only their requests
        if ($user->role === 'employee') {
            $query->where('user_id', $user->id);
        }

        // Apply filters if provided
        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        if ($request->has('leave_type_id')) {
            $query->where('leave_type_id', $request->leave_type_id);
        }

        if ($request->has('from_date')) {
            $query->where('start_date', '>=', $request->from_date);
        }

        if ($request->has('to_date')) {
            $query->where('end_date', '<=', $request->to_date);
        }

        // Get results
        $leaveRequests = $query->orderBy('created_at', 'desc')->get();

        return response()->json([
            'success' => true,
            'message' => 'Leave requests retrieved successfully',
            'data' => [
                'leave_requests' => $leaveRequests,
                'total' => $leaveRequests->count()
            ]
        ], 200);
    }

    /**
     * Get single leave request details
     * Admin can view any, Employee can view only own
     * 
     * GET /api/leave-requests/{id}
     */
    public function show(Request $request, $id)
    {
        $leaveRequest = LeaveRequest::with(['user', 'leaveType', 'approver'])->find($id);

        if (!$leaveRequest) {
            return response()->json([
                'success' => false,
                'message' => 'Leave request not found'
            ], 404);
        }

        // Check permissions
        $user = $request->user();
        if ($user->role === 'employee' && $leaveRequest->user_id !== $user->id) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You can only view your own leave requests.'
            ], 403);
        }

        return response()->json([
            'success' => true,
            'data' => [
                'leave_request' => $leaveRequest
            ]
        ], 200);
    }

    /**
     * Create new leave request (Employee)
     * 
     * POST /api/leave-requests
     */
    public function store(Request $request)
    {
        // Validation
        $validator = Validator::make($request->all(), [
            'leave_type_id' => 'required|exists:leave_types,id',
            'start_date' => 'required|date|after_or_equal:today',
            'end_date' => 'required|date|after_or_equal:start_date',
            'reason' => 'required|string|min:10|max:1000',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation errors',
                'errors' => $validator->errors()
            ], 422);
        }

        // Validate date range
        if (!DateHelper::isValidDateRange($request->start_date, $request->end_date)) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid date range. Start date must be before or equal to end date.'
            ], 422);
        }

        // Calculate working days
        $totalDays = DateHelper::calculateWorkingDays($request->start_date, $request->end_date);

        if ($totalDays === 0) {
            return response()->json([
                'success' => false,
                'message' => 'Leave request must include at least one working day.'
            ], 422);
        }

        // Check for overlapping leave requests
        $user = $request->user();
        $hasOverlap = LeaveRequest::where('user_id', $user->id)
            ->where('status', '!=', 'rejected')
            ->where(function ($query) use ($request) {
                $query->whereBetween('start_date', [$request->start_date, $request->end_date])
                    ->orWhereBetween('end_date', [$request->start_date, $request->end_date])
                    ->orWhere(function ($q) use ($request) {
                        $q->where('start_date', '<=', $request->start_date)
                            ->where('end_date', '>=', $request->end_date);
                    });
            })
            ->exists();

        if ($hasOverlap) {
            return response()->json([
                'success' => false,
                'message' => 'You already have a leave request for these dates.'
            ], 409); // 409 Conflict
        }

        // Check leave balance
        $leaveType = LeaveType::find($request->leave_type_id);

        $usedDays = LeaveRequest::where('user_id', $user->id)
            ->where('leave_type_id', $request->leave_type_id)
            ->where('status', 'approved')
            ->whereYear('start_date', Carbon::now()->year)
            ->sum('total_days');

        $remainingDays = $leaveType->days_allowed - $usedDays;

        if ($totalDays > $remainingDays) {
            return response()->json([
                'success' => false,
                'message' => "Insufficient leave balance. You have {$remainingDays} days remaining for {$leaveType->name}."
            ], 422);
        }

        // Create leave request
        $leaveRequest = LeaveRequest::create([
            'user_id' => $user->id,
            'leave_type_id' => $request->leave_type_id,
            'start_date' => $request->start_date,
            'end_date' => $request->end_date,
            'total_days' => $totalDays,
            'reason' => $request->reason,
            'status' => 'pending',
        ]);

        // Load relationships
        $leaveRequest->load(['user', 'leaveType']);

        // Send email notification to admin
        try {
            $adminUsers = \App\Models\User::where('role', 'admin')->get();

            // Debug: Log admin count
            Log::info('Found ' . $adminUsers->count() . ' admin users');


            foreach ($adminUsers as $admin) {
                Log::info('Sending email to: ' . $admin->email);
                Mail::to($admin->email)->send(new LeaveRequestSubmitted($leaveRequest));

                // Add 2 second delay between emails to avoid rate limit
                // if ($adminUsers->last()->id !== $admin->id) {
                //     sleep(2); // Wait 2 seconds before next email
                // }

                // Queue the email instead of sending immediately
                Mail::to($admin->email)->queue(new LeaveRequestSubmitted($leaveRequest));
            }
        } catch (\Exception $e) {
            // Log email error but don't fail the request
            Log::error('Failed to send leave request notification: ' . $e->getMessage());
        }

        return response()->json([
            'success' => true,
            'message' => 'Leave request submitted successfully',
            'data' => [
                'leave_request' => $leaveRequest,
                'remaining_balance' => $remainingDays - $totalDays
            ]
        ], 201);
    }

    /**
     * Update leave request (Employee can update only pending requests)
     * 
     * PUT /api/leave-requests/{id}
     */
    public function update(Request $request, $id)
    {
        // Find leave request
        $leaveRequest = LeaveRequest::find($id);

        if (!$leaveRequest) {
            return response()->json([
                'success' => false,
                'message' => 'Leave request not found'
            ], 404);
        }

        // Check permissions
        $user = $request->user();
        if ($user->role === 'employee' && $leaveRequest->user_id !== $user->id) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You can only update your own leave requests.'
            ], 403);
        }

        // Check if request is pending
        if ($leaveRequest->status !== 'pending') {
            return response()->json([
                'success' => false,
                'message' => "Cannot update leave request. Current status: {$leaveRequest->status}"
            ], 403);
        }

        // Validation
        $validator = Validator::make($request->all(), [
            'leave_type_id' => 'sometimes|exists:leave_types,id',
            'start_date' => 'sometimes|date|after_or_equal:today',
            'end_date' => 'sometimes|date|after_or_equal:start_date',
            'reason' => 'sometimes|string|min:10|max:1000',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation errors',
                'errors' => $validator->errors()
            ], 422);
        }

        // Update fields
        if ($request->has('leave_type_id')) {
            $leaveRequest->leave_type_id = $request->leave_type_id;
        }

        if ($request->has('start_date')) {
            $leaveRequest->start_date = $request->start_date;
        }

        if ($request->has('end_date')) {
            $leaveRequest->end_date = $request->end_date;
        }

        if ($request->has('reason')) {
            $leaveRequest->reason = $request->reason;
        }

        // Recalculate total days if dates changed
        if ($request->has('start_date') || $request->has('end_date')) {
            $leaveRequest->total_days = DateHelper::calculateWorkingDays(
                $leaveRequest->start_date,
                $leaveRequest->end_date
            );
        }

        $leaveRequest->save();
        $leaveRequest->load(['user', 'leaveType']);

        return response()->json([
            'success' => true,
            'message' => 'Leave request updated successfully',
            'data' => [
                'leave_request' => $leaveRequest
            ]
        ], 200);
    }

    /**
     * Delete leave request (Employee can delete only pending requests)
     * 
     * DELETE /api/leave-requests/{id}
     */
    public function destroy(Request $request, $id)
    {
        // Find leave request
        $leaveRequest = LeaveRequest::find($id);

        if (!$leaveRequest) {
            return response()->json([
                'success' => false,
                'message' => 'Leave request not found'
            ], 404);
        }

        // Check permissions
        $user = $request->user();
        if ($user->role === 'employee' && $leaveRequest->user_id !== $user->id) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You can only delete your own leave requests.'
            ], 403);
        }

        // Check if request is pending
        if ($leaveRequest->status !== 'pending') {
            return response()->json([
                'success' => false,
                'message' => "Cannot delete leave request. Current status: {$leaveRequest->status}"
            ], 403);
        }

        // Delete leave request
        $leaveRequest->delete();

        return response()->json([
            'success' => true,
            'message' => 'Leave request deleted successfully'
        ], 200);
    }
}
