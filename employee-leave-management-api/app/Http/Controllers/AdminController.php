<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\LeaveRequest;
use App\Models\User;
use Illuminate\Support\Facades\Validator;
use Carbon\Carbon;
use Illuminate\Support\Facades\Mail;
use App\Mail\LeaveApproved;
use App\Mail\LeaveRejected;
use Illuminate\Support\Facades\Log;

class AdminController extends Controller
{
    /**
     * Admin Dashboard - Get statistics
     * 
     * GET /api/admin/dashboard
     */
    public function dashboard()
    {
        // Total counts
        $totalEmployees = User::where('role', 'employee')->count();
        $totalLeaveRequests = LeaveRequest::count();
        $pendingRequests = LeaveRequest::where('status', 'pending')->count();
        $approvedRequests = LeaveRequest::where('status', 'approved')->count();
        $rejectedRequests = LeaveRequest::where('status', 'rejected')->count();

        // Current month statistics
        $currentMonth = Carbon::now()->month;
        $currentYear = Carbon::now()->year;

        $monthlyRequests = LeaveRequest::whereMonth('created_at', $currentMonth)
            ->whereYear('created_at', $currentYear)
            ->count();

        $monthlyApproved = LeaveRequest::where('status', 'approved')
            ->whereMonth('created_at', $currentMonth)
            ->whereYear('created_at', $currentYear)
            ->count();

        // Recent leave requests (last 10)
        $recentRequests = LeaveRequest::with(['user:id,name,email,department', 'leaveType:id,name'])
            ->orderBy('created_at', 'desc')
            ->limit(10)
            ->get();

        return response()->json([
            'success' => true,
            'data' => [
                'summary' => [
                    'total_employees' => $totalEmployees,
                    'total_leave_requests' => $totalLeaveRequests,
                    'pending_requests' => $pendingRequests,
                    'approved_requests' => $approvedRequests,
                    'rejected_requests' => $rejectedRequests,
                ],
                'current_month' => [
                    'total_requests' => $monthlyRequests,
                    'approved_requests' => $monthlyApproved,
                    'month' => Carbon::now()->format('F Y'),
                ],
                'recent_requests' => $recentRequests,
            ]
        ], 200);
    }

    /**
     * Get all pending leave requests
     * 
     * GET /api/admin/leave-requests/pending
     */
    public function pendingRequests()
    {
        $pendingRequests = LeaveRequest::with(['user:id,name,email,department', 'leaveType:id,name,days_allowed'])
            ->where('status', 'pending')
            ->orderBy('created_at', 'asc') // Oldest first (FIFO)
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Pending leave requests retrieved successfully',
            'data' => [
                'pending_requests' => $pendingRequests,
                'total' => $pendingRequests->count()
            ]
        ], 200);
    }

    /**
     * Approve leave request
     * 
     * POST /api/admin/leave-requests/{id}/approve
     */
    public function approveLeaveRequest(Request $request, $id)
    {
        // Find leave request
        $leaveRequest = LeaveRequest::find($id);

        if (!$leaveRequest) {
            return response()->json([
                'success' => false,
                'message' => 'Leave request not found'
            ], 404);
        }

        // Check if already processed
        if ($leaveRequest->status !== 'pending') {
            return response()->json([
                'success' => false,
                'message' => "Cannot approve. Leave request is already {$leaveRequest->status}."
            ], 403);
        }

        // Update leave request
        $leaveRequest->status = 'approved';
        $leaveRequest->approved_by = $request->user()->id;
        $leaveRequest->approved_at = Carbon::now();
        $leaveRequest->save();

        // Load relationships
        $leaveRequest->load(['user', 'leaveType', 'approver']);

        // Send email notification to employee
        try {
            Mail::to($leaveRequest->user->email)->send(new LeaveApproved($leaveRequest));
        } catch (\Exception $e) {
            Log::error('Failed to send leave approval notification: ' . $e->getMessage());
        }

        return response()->json([
            'success' => true,
            'message' => 'Leave request approved successfully',
            'data' => [
                'leave_request' => $leaveRequest
            ]
        ], 200);
    }

    /**
     * Reject leave request
     * 
     * POST /api/admin/leave-requests/{id}/reject
     */
    public function rejectLeaveRequest(Request $request, $id)
    {
        // Find leave request
        $leaveRequest = LeaveRequest::find($id);

        if (!$leaveRequest) {
            return response()->json([
                'success' => false,
                'message' => 'Leave request not found'
            ], 404);
        }

        // Check if already processed
        if ($leaveRequest->status !== 'pending') {
            return response()->json([
                'success' => false,
                'message' => "Cannot reject. Leave request is already {$leaveRequest->status}."
            ], 403);
        }

        // Validation
        $validator = Validator::make($request->all(), [
            'rejection_reason' => 'required|string|min:10|max:1000',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation errors',
                'errors' => $validator->errors()
            ], 422);
        }

        // Update leave request
        $leaveRequest->status = 'rejected';
        $leaveRequest->approved_by = $request->user()->id;
        $leaveRequest->approved_at = Carbon::now();
        $leaveRequest->rejection_reason = $request->rejection_reason;
        $leaveRequest->save();

        // Load relationships
        $leaveRequest->load(['user', 'leaveType', 'approver']);

        // Send email notification to employee
        try {
            Mail::to($leaveRequest->user->email)->send(new LeaveRejected($leaveRequest));
        } catch (\Exception $e) {
            Log::error('Failed to send leave rejection notification: ' . $e->getMessage());
        }

        return response()->json([
            'success' => true,
            'message' => 'Leave request rejected successfully',
            'data' => [
                'leave_request' => $leaveRequest
            ]
        ], 200);
    }

    /**
     * Get employee leave summary/history
     * 
     * GET /api/admin/reports/employee/{id}
     */
    public function employeeLeaveHistory($id)
    {
        // Find employee
        $employee = User::find($id);

        if (!$employee) {
            return response()->json([
                'success' => false,
                'message' => 'Employee not found'
            ], 404);
        }

        if ($employee->role !== 'employee') {
            return response()->json([
                'success' => false,
                'message' => 'User is not an employee'
            ], 400);
        }

        // Get all leave requests
        $leaveRequests = LeaveRequest::with(['leaveType:id,name', 'approver:id,name'])
            ->where('user_id', $id)
            ->orderBy('created_at', 'desc')
            ->get();

        // Calculate statistics per leave type (current year)
        $currentYear = Carbon::now()->year;
        $leaveTypes = \App\Models\LeaveType::all();
        $leaveBalance = [];

        foreach ($leaveTypes as $type) {
            $usedDays = LeaveRequest::where('user_id', $id)
                ->where('leave_type_id', $type->id)
                ->where('status', 'approved')
                ->whereYear('start_date', $currentYear)
                ->sum('total_days');

            $pendingDays = LeaveRequest::where('user_id', $id)
                ->where('leave_type_id', $type->id)
                ->where('status', 'pending')
                ->whereYear('start_date', $currentYear)
                ->sum('total_days');

            $leaveBalance[] = [
                'leave_type' => $type->name,
                'allowed_days' => $type->days_allowed,
                'used_days' => $usedDays,
                'pending_days' => $pendingDays,
                'remaining_days' => $type->days_allowed - $usedDays - $pendingDays,
            ];
        }

        // Overall statistics
        $totalRequests = $leaveRequests->count();
        $approvedCount = $leaveRequests->where('status', 'approved')->count();
        $rejectedCount = $leaveRequests->where('status', 'rejected')->count();
        $pendingCount = $leaveRequests->where('status', 'pending')->count();

        return response()->json([
            'success' => true,
            'data' => [
                'employee' => [
                    'id' => $employee->id,
                    'name' => $employee->name,
                    'email' => $employee->email,
                    'department' => $employee->department,
                ],
                'statistics' => [
                    'total_requests' => $totalRequests,
                    'approved' => $approvedCount,
                    'rejected' => $rejectedCount,
                    'pending' => $pendingCount,
                    'year' => $currentYear,
                ],
                'leave_balance' => $leaveBalance,
                'leave_history' => $leaveRequests,
            ]
        ], 200);
    }

    /**
     * Monthly leave report
     * 
     * GET /api/admin/reports/monthly
     */
    public function monthlyReport(Request $request)
    {
        // Get month and year from request or use current
        $month = $request->input('month', Carbon::now()->month);
        $year = $request->input('year', Carbon::now()->year);

        // Validate month and year
        if ($month < 1 || $month > 12) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid month. Must be between 1 and 12.'
            ], 422);
        }

        // Get leave requests for the specified month
        $leaveRequests = LeaveRequest::with(['user:id,name,department', 'leaveType:id,name'])
            ->whereMonth('start_date', $month)
            ->whereYear('start_date', $year)
            ->orderBy('start_date', 'asc')
            ->get();

        // Calculate statistics
        $totalRequests = $leaveRequests->count();
        $approvedRequests = $leaveRequests->where('status', 'approved')->count();
        $rejectedRequests = $leaveRequests->where('status', 'rejected')->count();
        $pendingRequests = $leaveRequests->where('status', 'pending')->count();

        $totalDaysRequested = $leaveRequests->sum('total_days');
        $totalDaysApproved = $leaveRequests->where('status', 'approved')->sum('total_days');

        // Group by leave type
        $byLeaveType = $leaveRequests->groupBy('leave_type.name')->map(function ($items, $key) {
            return [
                'leave_type' => $key,
                'count' => $items->count(),
                'total_days' => $items->sum('total_days'),
            ];
        })->values();

        // Group by department
        $byDepartment = $leaveRequests->groupBy('user.department')->map(function ($items, $key) {
            return [
                'department' => $key ?? 'N/A',
                'count' => $items->count(),
                'total_days' => $items->sum('total_days'),
            ];
        })->values();

        return response()->json([
            'success' => true,
            'data' => [
                'period' => [
                    'month' => $month,
                    'year' => $year,
                    'month_name' => Carbon::create($year, $month, 1)->format('F Y'),
                ],
                'summary' => [
                    'total_requests' => $totalRequests,
                    'approved' => $approvedRequests,
                    'rejected' => $rejectedRequests,
                    'pending' => $pendingRequests,
                    'total_days_requested' => $totalDaysRequested,
                    'total_days_approved' => $totalDaysApproved,
                ],
                'by_leave_type' => $byLeaveType,
                'by_department' => $byDepartment,
                'requests' => $leaveRequests,
            ]
        ], 200);
    }
}
