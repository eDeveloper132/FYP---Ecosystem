<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Leave Request Rejected</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
        }
        .header {
            background-color: #ef4444;
            color: white;
            padding: 20px;
            text-align: center;
            border-radius: 5px 5px 0 0;
        }
        .content {
            background-color: #f9fafb;
            padding: 30px;
            border: 1px solid #e5e7eb;
        }
        .rejection-badge {
            background-color: #fee2e2;
            color: #991b1b;
            padding: 10px 20px;
            border-radius: 20px;
            display: inline-block;
            font-weight: bold;
            margin: 20px 0;
        }
        .info-box {
            background-color: white;
            padding: 15px;
            margin: 15px 0;
            border-left: 4px solid #ef4444;
            border-radius: 4px;
        }
        .info-row {
            display: flex;
            justify-content: space-between;
            padding: 8px 0;
            border-bottom: 1px solid #e5e7eb;
        }
        .info-row:last-child {
            border-bottom: none;
        }
        .label {
            font-weight: bold;
            color: #6b7280;
        }
        .value {
            color: #111827;
        }
        .reason-box {
            background-color: #fef2f2;
            border: 2px solid #ef4444;
            padding: 20px;
            margin: 20px 0;
            border-radius: 8px;
        }
        .footer {
            text-align: center;
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #e5e7eb;
            color: #6b7280;
            font-size: 12px;
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>❌ Leave Request Not Approved</h1>
    </div>
    
    <div class="content">
        <p>Dear {{ $leaveRequest->user->name }},</p>
        
        <div style="text-align: center;">
            <span class="rejection-badge">✗ REJECTED</span>
        </div>
        
        <p>We regret to inform you that your leave request has not been approved.</p>
        
        <div class="info-box">
            <h3 style="margin-top: 0; color: #ef4444;">Leave Request Details</h3>
            <div class="info-row">
                <span class="label">Leave Type:</span>
                <span class="value">{{ $leaveRequest->leaveType->name }}</span>
            </div>
            <div class="info-row">
                <span class="label">Requested Dates:</span>
                <span class="value">
                    {{ \Carbon\Carbon::parse($leaveRequest->start_date)->format('M d') }} - 
                    {{ \Carbon\Carbon::parse($leaveRequest->end_date)->format('M d, Y') }}
                </span>
            </div>
            <div class="info-row">
                <span class="label">Total Days:</span>
                <span class="value">{{ $leaveRequest->total_days }} working day(s)</span>
            </div>
            <div class="info-row">
                <span class="label">Processed By:</span>
                <span class="value">{{ $leaveRequest->approver->name }}</span>
            </div>
            <div class="info-row">
                <span class="label">Processed On:</span>
                <span class="value">{{ \Carbon\Carbon::parse($leaveRequest->approved_at)->format('F d, Y h:i A') }}</span>
            </div>
        </div>
        
        <div class="reason-box">
            <h4 style="margin-top: 0; color: #ef4444;">Reason for Rejection:</h4>
            <p style="margin-bottom: 0;">{{ $leaveRequest->rejection_reason }}</p>
        </div>
        
        <p style="margin-top: 20px;">If you would like to discuss this decision or submit a new request for different dates, please feel free to contact your supervisor or HR department.</p>
        
        <p>Thank you for your understanding.</p>
        
        <p>Best regards,<br>
        <strong>HR Department</strong></p>
    </div>
    
    <div class="footer">
        <p>This is an automated notification from Employee Leave Management System.</p>
        <p>&copy; {{ date('Y') }} Your Company Name. All rights reserved.</p>
    </div>
</body>
</html>