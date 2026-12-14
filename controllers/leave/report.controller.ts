import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { LeaveRequest } from '../../models/leave/LeaveRequest.js';
import { LeaveType } from '../../models/leave/LeaveType.js';
import { LeaveUser } from '../../models/leave/User.js';
import { formatMonthName, parseIsoDateStart } from '../../helpers/leave-date.helper.js';
import { round2 } from '../../helpers/formatter.helper.js';
import { asyncHandler } from '../../helpers/api-error.helper.js';

function yearRange(year: number): { start: Date; end: Date } {
  return {
    start: new Date(Date.UTC(year, 0, 1)),
    end: new Date(Date.UTC(year, 11, 31, 23, 59, 59, 999))
  };
}

function categorizePattern(frequency: number, totalDays: number): string {
  if (frequency >= 5 || totalDays >= 20) return 'High Frequency';
  if (frequency >= 3 || totalDays >= 10) return 'Moderate';
  return 'Low Usage';
}

export const leaveBalanceSummary = asyncHandler(async (req: Request, res: Response) => {
  const year = Number(req.query.year ?? new Date().getUTCFullYear());
  const { start, end } = yearRange(year);

  const [employees, leaveTypes, yearRequests] = await Promise.all([
    LeaveUser.find({ role: 'employee' }).lean(),
    LeaveType.find().lean(),
    LeaveRequest.find({ start_date: { $gte: start, $lte: end } }).lean()
  ]);

  const summary = employees.map((emp) => {
    const empId = emp._id.toString();
    const empReqs = yearRequests.filter((r) => r.user_id.toString() === empId);

    return {
      employee_id: empId,
      employee_name: emp.name,
      department: emp.department ?? null,
      leave_types: leaveTypes.map((lt) => {
        const ltId = lt._id.toString();
        const matching = empReqs.filter((r) => r.leave_type_id.toString() === ltId);
        const used = matching.filter((r) => r.status === 'approved').reduce((s, r) => s + r.total_days, 0);
        const pending = matching.filter((r) => r.status === 'pending').reduce((s, r) => s + r.total_days, 0);
        return {
          leave_type: lt.name,
          allowed: lt.days_allowed,
          used,
          pending,
          available: lt.days_allowed - used - pending
        };
      })
    };
  });

  res.status(200).json({
    success: true,
    data: { year, employees: summary, total_employees: summary.length }
  });
});

export const departmentAnalytics = asyncHandler(async (req: Request, res: Response) => {
  const year = Number(req.query.year ?? new Date().getUTCFullYear());
  const month = req.query.month ? Number(req.query.month) : null;

  const start = month ? new Date(Date.UTC(year, month - 1, 1)) : new Date(Date.UTC(year, 0, 1));
  const end = month
    ? new Date(Date.UTC(year, month, 0, 23, 59, 59, 999))
    : new Date(Date.UTC(year, 11, 31, 23, 59, 59, 999));

  const requests = await LeaveRequest.find({ start_date: { $gte: start, $lte: end } })
    .populate('user_id', 'name department')
    .populate('leave_type_id', 'name');

  const deptGroups = new Map<string, typeof requests>();
  for (const r of requests) {
    const u = r.user_id as unknown as { department?: string | null };
    const dept = u?.department || 'N/A';
    const arr = deptGroups.get(dept) || [];
    arr.push(r);
    deptGroups.set(dept, arr);
  }

  const departments = Array.from(deptGroups.entries()).map(([department, items]) => {
    const approved = items.filter((i) => i.status === 'approved');
    const rejected = items.filter((i) => i.status === 'rejected');
    const pending = items.filter((i) => i.status === 'pending');
    const approvedDays = approved.reduce((s, i) => s + i.total_days, 0);

    const typeCounts = new Map<string, number>();
    for (const a of approved) {
      const lt = a.leave_type_id as unknown as { name?: string };
      const name = lt?.name || 'N/A';
      typeCounts.set(name, (typeCounts.get(name) || 0) + 1);
    }
    const mostCommon =
      Array.from(typeCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';

    return {
      department,
      total_requests: items.length,
      approved: approved.length,
      rejected: rejected.length,
      pending: pending.length,
      total_days_approved: approvedDays,
      average_days_per_request: approved.length > 0 ? round2(approvedDays / approved.length) : 0,
      most_common_leave_type: mostCommon
    };
  });

  res.status(200).json({
    success: true,
    data: {
      period: {
        year,
        month: month ? formatMonthName(year, month) : 'Full Year'
      },
      departments,
      total_departments: departments.length
    }
  });
});

export const leaveTrends = asyncHandler(async (req: Request, res: Response) => {
  const year = Number(req.query.year ?? new Date().getUTCFullYear());
  const { start, end } = yearRange(year);

  const requests = await LeaveRequest.find({ start_date: { $gte: start, $lte: end } })
    .populate('leave_type_id', 'name');

  const monthlyTrends = Array.from({ length: 12 }, (_, idx) => {
    const m = idx + 1;
    const mReqs = requests.filter((r) => new Date(r.start_date).getUTCMonth() + 1 === m);
    return {
      month: formatMonthName(year, m),
      month_number: m,
      total_requests: mReqs.length,
      approved: mReqs.filter((r) => r.status === 'approved').length,
      rejected: mReqs.filter((r) => r.status === 'rejected').length,
      pending: mReqs.filter((r) => r.status === 'pending').length,
      total_days: mReqs.filter((r) => r.status === 'approved').reduce((s, r) => s + r.total_days, 0)
    };
  });

  const ltMap = new Map<string, { leave_type: string; count: number; total_days: number }>();
  for (const r of requests.filter((x) => x.status === 'approved')) {
    const lt = r.leave_type_id as unknown as { name?: string };
    const name = lt?.name || 'Unknown';
    const cur = ltMap.get(name) || { leave_type: name, count: 0, total_days: 0 };
    cur.count += 1;
    cur.total_days += r.total_days;
    ltMap.set(name, cur);
  }

  const sorted = [...monthlyTrends].sort((a, b) => b.total_requests - a.total_requests);
  const peak = sorted[0];
  const lowest = sorted[sorted.length - 1];

  res.status(200).json({
    success: true,
    data: {
      year,
      monthly_trends: monthlyTrends,
      leave_type_breakdown: Array.from(ltMap.values()),
      insights: {
        peak_month: peak?.month || 'N/A',
        peak_month_requests: peak?.total_requests || 0,
        lowest_month: lowest?.month || 'N/A',
        lowest_month_requests: lowest?.total_requests || 0,
        total_annual_requests: monthlyTrends.reduce((s, m) => s + m.total_requests, 0),
        total_annual_days: monthlyTrends.reduce((s, m) => s + m.total_days, 0)
      }
    }
  });
});

export const yearComparison = asyncHandler(async (req: Request, res: Response) => {
  const currentYear = Number(req.query.current_year ?? new Date().getUTCFullYear());
  const previousYear = Number(req.query.previous_year ?? currentYear - 1);

  async function statsFor(yr: number) {
    const { start, end } = yearRange(yr);
    const reqs = await LeaveRequest.find({ start_date: { $gte: start, $lte: end } }).lean();
    const approved = reqs.filter((r) => r.status === 'approved');
    return {
      year: yr,
      total_requests: reqs.length,
      approved: approved.length,
      rejected: reqs.filter((r) => r.status === 'rejected').length,
      pending: reqs.filter((r) => r.status === 'pending').length,
      total_days_approved: approved.reduce((s, r) => s + r.total_days, 0),
      approval_rate: reqs.length > 0 ? round2((approved.length / reqs.length) * 100) : 0
    };
  }

  const [cur, prev] = await Promise.all([statsFor(currentYear), statsFor(previousYear)]);

  res.status(200).json({
    success: true,
    data: {
      comparison: [cur, prev],
      changes: {
        requests_change: cur.total_requests - prev.total_requests,
        requests_change_percentage:
          prev.total_requests > 0
            ? round2(((cur.total_requests - prev.total_requests) / prev.total_requests) * 100)
            : 0,
        days_change: cur.total_days_approved - prev.total_days_approved,
        approval_rate_change: round2(cur.approval_rate - prev.approval_rate)
      }
    }
  });
});

export const attendancePatterns = asyncHandler(async (req: Request, res: Response) => {
  const year = Number(req.query.year ?? new Date().getUTCFullYear());
  const { start, end } = yearRange(year);

  const [employees, leaveTypes, yearRequests] = await Promise.all([
    LeaveUser.find({ role: 'employee' }).lean(),
    LeaveType.find().lean(),
    LeaveRequest.find({ start_date: { $gte: start, $lte: end } }).lean()
  ]);
  const ltMap = new Map(leaveTypes.map((lt) => [lt._id.toString(), lt.name]));

  const patterns = employees
    .map((emp) => {
      const empId = emp._id.toString();
      const approved = yearRequests
        .filter((r) => r.user_id.toString() === empId && r.status === 'approved')
        .sort((a, b) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime());

      const totalDays = approved.reduce((s, r) => s + r.total_days, 0);
      const frequency = approved.length;

      const typeCounts = new Map<string, number>();
      for (const a of approved) {
        const key = a.leave_type_id.toString();
        typeCounts.set(key, (typeCounts.get(key) || 0) + 1);
      }
      const topTypeId = Array.from(typeCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0];

      const gaps: number[] = [];
      for (let i = 1; i < approved.length; i++) {
        const prev = approved[i - 1];
        const curr = approved[i];
        if (prev && curr) {
          const diffDays = Math.abs(
            Math.round((new Date(curr.start_date).getTime() - new Date(prev.start_date).getTime()) / 86400000)
          );
          gaps.push(diffDays);
        }
      }
      const avgGap = gaps.length > 0 ? Math.round((gaps.reduce((a, b) => a + b, 0) / gaps.length) * 10) / 10 : 0;

      return {
        employee_id: empId,
        employee_name: emp.name,
        department: emp.department ?? null,
        total_leave_days: totalDays,
        leave_frequency: frequency,
        most_common_leave_type: topTypeId ? ltMap.get(topTypeId) || 'N/A' : 'N/A',
        average_days_between_leaves: avgGap,
        pattern: categorizePattern(frequency, totalDays)
      };
    })
    .sort((a, b) => b.total_leave_days - a.total_leave_days);

  const avgDays =
    patterns.length > 0
      ? round2(patterns.reduce((s, p) => s + p.total_leave_days, 0) / patterns.length)
      : 0;

  res.status(200).json({
    success: true,
    data: {
      year,
      patterns,
      summary: {
        total_employees: patterns.length,
        high_frequency_users: patterns.filter((p) => p.pattern === 'High Frequency').length,
        average_days_per_employee: avgDays
      }
    }
  });
});

export const exportCSV = asyncHandler(async (req: Request, res: Response) => {
  const year = Number(req.query.year ?? new Date().getUTCFullYear());
  const status = typeof req.query.status === 'string' && req.query.status ? req.query.status : null;
  const { start, end } = yearRange(year);

  const filter: Record<string, unknown> = { start_date: { $gte: start, $lte: end } };
  if (status) filter.status = status;

  const leaveRequests = await LeaveRequest.find(filter)
    .populate('user_id', 'name email department')
    .populate('leave_type_id', 'name')
    .populate('approved_by', 'name')
    .sort({ createdAt: -1 });

  const headers = [
    'ID', 'Employee Name', 'Email', 'Department', 'Leave Type',
    'Start Date', 'End Date', 'Total Days', 'Reason', 'Status',
    'Approved By', 'Approved Date', 'Rejection Reason', 'Created Date'
  ];

  const rows: string[][] = [headers];
  for (const r of leaveRequests) {
    const u = r.user_id as unknown as { name?: string; email?: string; department?: string | null };
    const lt = r.leave_type_id as unknown as { name?: string };
    const app = r.approved_by as unknown as { name?: string } | null;

    rows.push([
      r._id.toString(),
      u?.name || 'N/A',
      u?.email || 'N/A',
      u?.department || 'N/A',
      lt?.name || 'N/A',
      r.start_date.toISOString().slice(0, 10),
      r.end_date.toISOString().slice(0, 10),
      String(r.total_days),
      r.reason,
      r.status.toUpperCase(),
      app?.name || 'N/A',
      r.approved_at ? r.approved_at.toISOString() : 'N/A',
      r.rejection_reason || 'N/A',
      r.createdAt.toISOString()
    ]);
  }

  const csv = rows
    .map((row) =>
      row
        .map((field) => (field.includes(',') || field.includes('"') || field.includes('\n') ? `"${field.replace(/"/g, '""')}"` : field))
        .join(',')
    )
    .join('\n') + '\n';

  res.status(200).json({
    success: true,
    data: {
      filename: `leave_requests_${year}.csv`,
      csv_content: csv,
      total_records: leaveRequests.length,
      year,
      status_filter: status || 'all'
    }
  });
});

export const advancedSearch = asyncHandler(async (req: Request, res: Response) => {
  const filter: Record<string, unknown> = {};

  if (typeof req.query.leave_type_id === 'string' && mongoose.isValidObjectId(req.query.leave_type_id)) {
    filter.leave_type_id = new mongoose.Types.ObjectId(req.query.leave_type_id);
  }
  if (typeof req.query.status === 'string' && req.query.status) {
    filter.status = req.query.status;
  }
  if (typeof req.query.from_date === 'string') {
    const d = parseIsoDateStart(req.query.from_date);
    if (d) filter.start_date = { $gte: d };
  }
  if (typeof req.query.to_date === 'string') {
    const d = parseIsoDateStart(req.query.to_date);
    if (d) filter.end_date = { $lte: d };
  }
  if (req.query.min_days !== undefined || req.query.max_days !== undefined) {
    const daysFilter: Record<string, number> = {};
    if (req.query.min_days !== undefined) daysFilter.$gte = Number(req.query.min_days);
    if (req.query.max_days !== undefined) daysFilter.$lte = Number(req.query.max_days);
    filter.total_days = daysFilter;
  }

  // Filter by employee_name or department via LeaveUser lookup
  if (typeof req.query.employee_name === 'string' || typeof req.query.department === 'string') {
    const userFilter: Record<string, unknown> = {};
    if (typeof req.query.employee_name === 'string' && req.query.employee_name.trim()) {
      const esc = req.query.employee_name.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      userFilter.name = new RegExp(esc, 'i');
    }
    if (typeof req.query.department === 'string' && req.query.department.trim()) {
      userFilter.department = req.query.department.trim();
    }
    const matchingUsers = await LeaveUser.find(userFilter).select('_id').lean();
    filter.user_id = { $in: matchingUsers.map((u) => u._id) };
  }

  const sortFieldMap: Record<string, string> = {
    created_at: 'createdAt',
    start_date: 'start_date',
    end_date: 'end_date',
    total_days: 'total_days',
    status: 'status'
  };
  const sortBy = sortFieldMap[String(req.query.sort_by || 'created_at')] || 'createdAt';
  const sortDir = String(req.query.sort_order || 'desc').toLowerCase() === 'asc' ? 1 : -1;

  const page = Math.max(1, Number(req.query.page || 1));
  const perPage = Math.max(1, Math.min(100, Number(req.query.per_page || 15)));
  const skip = (page - 1) * perPage;

  const [total, items] = await Promise.all([
    LeaveRequest.countDocuments(filter),
    LeaveRequest.find(filter)
      .populate('user_id', 'name email department')
      .populate('leave_type_id', 'name')
      .populate('approved_by', 'name')
      .sort({ [sortBy]: sortDir })
      .skip(skip)
      .limit(perPage)
  ]);

  const lastPage = Math.max(1, Math.ceil(total / perPage));
  const filtersApplied: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(req.query)) {
    if (!['page', 'per_page', 'sort_by', 'sort_order'].includes(k)) {
      filtersApplied[k] = v;
    }
  }

  res.status(200).json({
    success: true,
    data: {
      leave_requests: items,
      pagination: {
        total,
        per_page: perPage,
        current_page: page,
        last_page: lastPage,
        from: total > 0 ? skip + 1 : null,
        to: total > 0 ? Math.min(skip + perPage, total) : null
      },
      filters_applied: filtersApplied
    }
  });
});
