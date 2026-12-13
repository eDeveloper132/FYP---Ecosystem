<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\LeaveRequest;
use App\Models\LeaveType;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class ReportController extends Controller
{
    /**
     * Company-wide leave balance summary
     * Shows all employees' leave balances across all leave types
     * 
     * GET /api/reports/leave-balance-summary
     */
    public function leaveBalanceSummary(Request $request)
    {
        $year = $request->input('year', Carbon::now()->year);
        
        $employees = User::where('role', 'employee')->get();
        $leaveTypes = LeaveType::all();
        
        $summary = [];
        
        foreach ($employees as $employee) {
            $employeeBalance = [
                'employee_id' => $employee->id,
                'employee_name' => $employee->name,
                'department' => $employee->department,
                'leave_types' => []
            ];
            
            foreach ($leaveTypes as $type) {
                $usedDays = LeaveRequest::where('user_id', $employee->id)
                    ->where('leave_type_id', $type->id)
                    ->where('status', 'approved')
                    ->whereYear('start_date', $year)
                    ->sum('total_days');
                
                $pendingDays = LeaveRequest::where('user_id', $employee->id)
                    ->where('leave_type_id', $type->id)
                    ->where('status', 'pending')
                    ->whereYear('start_date', $year)
                    ->sum('total_days');
                
                $employeeBalance['leave_types'][] = [
                    'leave_type' => $type->name,
                    'allowed' => $type->days_allowed,
                    'used' => $usedDays,
                    'pending' => $pendingDays,
                    'available' => $type->days_allowed - $usedDays - $pendingDays
                ];
            }
            
            $summary[] = $employeeBalance;
        }
        
        return response()->json([
            'success' => true,
            'data' => [
                'year' => $year,
                'employees' => $summary,
                'total_employees' => count($summary)
            ]
        ], 200);
    }

    /**
     * Department-wise leave analytics
     * Shows leave patterns by department
     * 
     * GET /api/reports/department-analytics
     */
    public function departmentAnalytics(Request $request)
    {
        $year = $request->input('year', Carbon::now()->year);
        $month = $request->input('month');
        
        // Build query
        $query = LeaveRequest::with(['user:id,name,department', 'leaveType:id,name'])
            ->whereYear('start_date', $year);
        
        if ($month) {
            $query->whereMonth('start_date', $month);
        }
        
        $leaveRequests = $query->get();
        
        // Group by department
        $departmentStats = $leaveRequests->groupBy('user.department')->map(function ($items, $department) {
            $approved = $items->where('status', 'approved');
            $rejected = $items->where('status', 'rejected');
            $pending = $items->where('status', 'pending');
            
            return [
                'department' => $department ?? 'N/A',
                'total_requests' => $items->count(),
                'approved' => $approved->count(),
                'rejected' => $rejected->count(),
                'pending' => $pending->count(),
                'total_days_approved' => $approved->sum('total_days'),
                'average_days_per_request' => $approved->count() > 0 
                    ? round($approved->sum('total_days') / $approved->count(), 2) 
                    : 0,
                'most_common_leave_type' => $approved->groupBy('leave_type.name')
                    ->map(fn($group) => $group->count())
                    ->sortDesc()
                    ->keys()
                    ->first() ?? 'N/A'
            ];
        })->values();
        
        return response()->json([
            'success' => true,
            'data' => [
                'period' => [
                    'year' => $year,
                    'month' => $month ? Carbon::create($year, $month, 1)->format('F') : 'Full Year'
                ],
                'departments' => $departmentStats,
                'total_departments' => $departmentStats->count()
            ]
        ], 200);
    }

    /**
     * Leave trends analysis
     * Shows leave patterns over time
     * 
     * GET /api/reports/leave-trends
     */
    public function leaveTrends(Request $request)
    {
        $year = $request->input('year', Carbon::now()->year);
        
        // Monthly breakdown
        $monthlyData = [];
        
        for ($month = 1; $month <= 12; $month++) {
            $monthRequests = LeaveRequest::whereYear('start_date', $year)
                ->whereMonth('start_date', $month)
                ->get();
            
            $monthlyData[] = [
                'month' => Carbon::create($year, $month, 1)->format('F'),
                'month_number' => $month,
                'total_requests' => $monthRequests->count(),
                'approved' => $monthRequests->where('status', 'approved')->count(),
                'rejected' => $monthRequests->where('status', 'rejected')->count(),
                'pending' => $monthRequests->where('status', 'pending')->count(),
                'total_days' => $monthRequests->where('status', 'approved')->sum('total_days')
            ];
        }
        
        // Leave type breakdown
        $leaveTypeBreakdown = LeaveRequest::with('leaveType:id,name')
            ->whereYear('start_date', $year)
            ->where('status', 'approved')
            ->get()
            ->groupBy('leaveType.name')
            ->map(function ($items, $type) {
                return [
                    'leave_type' => $type,
                    'count' => $items->count(),
                    'total_days' => $items->sum('total_days')
                ];
            })
            ->values();
        
        // Peak months
        $sortedMonths = collect($monthlyData)->sortByDesc('total_requests')->values();
        $peakMonth = $sortedMonths->first();
        $lowestMonth = $sortedMonths->last();
        
        return response()->json([
            'success' => true,
            'data' => [
                'year' => $year,
                'monthly_trends' => $monthlyData,
                'leave_type_breakdown' => $leaveTypeBreakdown,
                'insights' => [
                    'peak_month' => $peakMonth['month'] ?? 'N/A',
                    'peak_month_requests' => $peakMonth['total_requests'] ?? 0,
                    'lowest_month' => $lowestMonth['month'] ?? 'N/A',
                    'lowest_month_requests' => $lowestMonth['total_requests'] ?? 0,
                    'total_annual_requests' => collect($monthlyData)->sum('total_requests'),
                    'total_annual_days' => collect($monthlyData)->sum('total_days')
                ]
            ]
        ], 200);
    }

    /**
     * Year-over-year comparison
     * Compare leave statistics across different years
     * 
     * GET /api/reports/year-comparison
     */
    public function yearComparison(Request $request)
    {
        $currentYear = $request->input('current_year', Carbon::now()->year);
        $previousYear = $request->input('previous_year', $currentYear - 1);
        
        $years = [$currentYear, $previousYear];
        $comparison = [];
        
        foreach ($years as $year) {
            $yearRequests = LeaveRequest::whereYear('start_date', $year)->get();
            
            $comparison[$year] = [
                'year' => $year,
                'total_requests' => $yearRequests->count(),
                'approved' => $yearRequests->where('status', 'approved')->count(),
                'rejected' => $yearRequests->where('status', 'rejected')->count(),
                'pending' => $yearRequests->where('status', 'pending')->count(),
                'total_days_approved' => $yearRequests->where('status', 'approved')->sum('total_days'),
                'approval_rate' => $yearRequests->count() > 0 
                    ? round(($yearRequests->where('status', 'approved')->count() / $yearRequests->count()) * 100, 2)
                    : 0
            ];
        }
        
        // Calculate changes
        $currentData = $comparison[$currentYear];
        $previousData = $comparison[$previousYear];
        
        $changes = [
            'requests_change' => $currentData['total_requests'] - $previousData['total_requests'],
            'requests_change_percentage' => $previousData['total_requests'] > 0
                ? round((($currentData['total_requests'] - $previousData['total_requests']) / $previousData['total_requests']) * 100, 2)
                : 0,
            'days_change' => $currentData['total_days_approved'] - $previousData['total_days_approved'],
            'approval_rate_change' => $currentData['approval_rate'] - $previousData['approval_rate']
        ];
        
        return response()->json([
            'success' => true,
            'data' => [
                'comparison' => array_values($comparison),
                'changes' => $changes
            ]
        ], 200);
    }

    /**
     * Employee attendance patterns
     * Identifies patterns in employee leave usage
     * 
     * GET /api/reports/attendance-patterns
     */
    public function attendancePatterns(Request $request)
    {
        $year = $request->input('year', Carbon::now()->year);
        
        $employees = User::where('role', 'employee')->get();
        
        $patterns = $employees->map(function ($employee) use ($year) {
            $requests = LeaveRequest::where('user_id', $employee->id)
                ->whereYear('start_date', $year)
                ->get();
            
            $approved = $requests->where('status', 'approved');
            
            // Calculate frequency
            $totalDays = $approved->sum('total_days');
            $frequency = $approved->count();
            
            // Find most common leave type
            $mostCommonType = $approved->groupBy('leave_type_id')
                ->map(fn($group) => $group->count())
                ->sortDesc()
                ->keys()
                ->first();
            
            $leaveTypeName = $mostCommonType 
                ? LeaveType::find($mostCommonType)->name 
                : 'N/A';
            
            // Calculate average gap between leaves
            $dates = $approved->pluck('start_date')->sort()->values();
            $gaps = [];
            
            for ($i = 1; $i < count($dates); $i++) {
                $gap = Carbon::parse($dates[$i])->diffInDays(Carbon::parse($dates[$i-1]));
                $gaps[] = $gap;
            }
            
            $averageGap = count($gaps) > 0 ? round(array_sum($gaps) / count($gaps), 1) : 0;
            
            return [
                'employee_id' => $employee->id,
                'employee_name' => $employee->name,
                'department' => $employee->department,
                'total_leave_days' => $totalDays,
                'leave_frequency' => $frequency,
                'most_common_leave_type' => $leaveTypeName,
                'average_days_between_leaves' => $averageGap,
                'pattern' => $this->categorizePattern($frequency, $totalDays)
            ];
        });
        
        // Sort by total leave days descending
        $sortedPatterns = $patterns->sortByDesc('total_leave_days')->values();
        
        return response()->json([
            'success' => true,
            'data' => [
                'year' => $year,
                'patterns' => $sortedPatterns,
                'summary' => [
                    'total_employees' => $patterns->count(),
                    'high_frequency_users' => $patterns->where('pattern', 'High Frequency')->count(),
                    'average_days_per_employee' => round($patterns->avg('total_leave_days'), 2)
                ]
            ]
        ], 200);
    }

    /**
     * Export leave data to CSV format
     * 
     * GET /api/reports/export-csv
     */
    public function exportCSV(Request $request)
    {
        $year = $request->input('year', Carbon::now()->year);
        $status = $request->input('status'); // optional filter
        
        // Build query
        $query = LeaveRequest::with(['user:id,name,email,department', 'leaveType:id,name', 'approver:id,name'])
            ->whereYear('start_date', $year);
        
        if ($status) {
            $query->where('status', $status);
        }
        
        $leaveRequests = $query->orderBy('created_at', 'desc')->get();
        
        // Generate CSV content
        $csvData = [];
        
        // Headers
        $csvData[] = [
            'ID',
            'Employee Name',
            'Email',
            'Department',
            'Leave Type',
            'Start Date',
            'End Date',
            'Total Days',
            'Reason',
            'Status',
            'Approved By',
            'Approved Date',
            'Rejection Reason',
            'Created Date'
        ];
        
        // Data rows
        foreach ($leaveRequests as $request) {
            $csvData[] = [
                $request->id,
                $request->user->name,
                $request->user->email,
                $request->user->department ?? 'N/A',
                $request->leaveType->name,
                $request->start_date,
                $request->end_date,
                $request->total_days,
                $request->reason,
                strtoupper($request->status),
                $request->approver->name ?? 'N/A',
                $request->approved_at ? Carbon::parse($request->approved_at)->format('Y-m-d H:i:s') : 'N/A',
                $request->rejection_reason ?? 'N/A',
                $request->created_at->format('Y-m-d H:i:s')
            ];
        }
        
        // Convert to CSV string
        $csv = '';
        foreach ($csvData as $row) {
            $csv .= implode(',', array_map(function($field) {
                // Escape fields containing commas or quotes
                if (strpos($field, ',') !== false || strpos($field, '"') !== false) {
                    return '"' . str_replace('"', '""', $field) . '"';
                }
                return $field;
            }, $row)) . "\n";
        }
        
        return response()->json([
            'success' => true,
            'data' => [
                'filename' => "leave_requests_{$year}.csv",
                'csv_content' => $csv,
                'total_records' => count($leaveRequests),
                'year' => $year,
                'status_filter' => $status ?? 'all'
            ]
        ], 200);
    }

    /**
     * Helper: Categorize leave pattern
     */
    private function categorizePattern($frequency, $totalDays)
    {
        if ($frequency >= 5 || $totalDays >= 20) {
            return 'High Frequency';
        } elseif ($frequency >= 3 || $totalDays >= 10) {
            return 'Moderate';
        } else {
            return 'Low Usage';
        }
    }

    /**
     * Advanced search with multiple filters
     * 
     * GET /api/reports/advanced-search
     */
    public function advancedSearch(Request $request)
    {
        $query = LeaveRequest::with(['user:id,name,email,department', 'leaveType:id,name', 'approver:id,name']);
        
        // Apply filters
        if ($request->has('employee_name')) {
            $query->whereHas('user', function($q) use ($request) {
                $q->where('name', 'LIKE', '%' . $request->employee_name . '%');
            });
        }
        
        if ($request->has('department')) {
            $query->whereHas('user', function($q) use ($request) {
                $q->where('department', $request->department);
            });
        }
        
        if ($request->has('leave_type_id')) {
            $query->where('leave_type_id', $request->leave_type_id);
        }
        
        if ($request->has('status')) {
            $query->where('status', $request->status);
        }
        
        if ($request->has('from_date')) {
            $query->where('start_date', '>=', $request->from_date);
        }
        
        if ($request->has('to_date')) {
            $query->where('end_date', '<=', $request->to_date);
        }
        
        if ($request->has('min_days')) {
            $query->where('total_days', '>=', $request->min_days);
        }
        
        if ($request->has('max_days')) {
            $query->where('total_days', '<=', $request->max_days);
        }
        
        // Sorting
        $sortBy = $request->input('sort_by', 'created_at');
        $sortOrder = $request->input('sort_order', 'desc');
        $query->orderBy($sortBy, $sortOrder);
        
        // Pagination
        $perPage = $request->input('per_page', 15);
        $results = $query->paginate($perPage);
        
        return response()->json([
            'success' => true,
            'data' => [
                'leave_requests' => $results->items(),
                'pagination' => [
                    'total' => $results->total(),
                    'per_page' => $results->perPage(),
                    'current_page' => $results->currentPage(),
                    'last_page' => $results->lastPage(),
                    'from' => $results->firstItem(),
                    'to' => $results->lastItem()
                ],
                'filters_applied' => $request->except(['page', 'per_page', 'sort_by', 'sort_order'])
            ]
        ], 200);
    }
}