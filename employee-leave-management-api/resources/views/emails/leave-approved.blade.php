<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Leave Request Approved</title>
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
            background-color: #10b981;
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
        .success-badge {
            background-color: #d1fae5;
            color: #065f46;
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
            border-left: 4px solid #10b981;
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
        .highlight-box {
            background-color: #ecfdf5;
            border: 2px solid #10b981;
            padding: 20px;
            margin: 20px 0;
            border-radius: 8px;
            text-align: center;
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
        <h1>✅ Leave Request Approved!</h1>
    </div>
    
    <div class="content">
        <p>Dear {{ $leaveRequest->user->name }},</p>
        
        <div style="text-align: center;">
            <span class="success-badge">✓ APPROVED</span>
        </div>
        
        <p>Great news! Your leave request has been approved by {{ $leaveRequest->approver->name }}.</p>
        
        <div class="info-box">
            <h3 style="margin-top: 0; color: #10b981;">Approved Leave Details</h3>
            <div class="info-row">
                <span class="label">Leave Type:</span>
                <span class="value">{{ $leaveRequest->leaveType->name }}</span>
            </div>
            <div class="info-row">
                <span class="label">Start Date:</span>
                <span class="value">{{ \Carbon\Carbon::parse($leaveRequest->start_date)->format('F d, Y') }}</span>
            </div>
            <div class="info-row">
                <span class="label">End Date:</span>
                <span class="value">{{ \Carbon\Carbon::parse($leaveRequest->end_date)->format('F d, Y') }}</span>
            </div>
            <div class="info-row">
                <span class="label">Total Days:</span>
                <span class="value">{{ $leaveRequest->total_days }} working day(s)</span>
            </div>
            <div class="info-row">
                <span class="label">Approved By:</span>
                <span class="value">{{ $leaveRequest->approver->name }}</span>
            </div>
            <div class="info-row">
                <span class="label">Approved On:</span>
                <span class="value">{{ \Carbon\Carbon::parse($leaveRequest->approved_at)->format('F d, Y h:i A') }}</span>
            </div>
        </div>
        
        <div class="highlight-box">
            <p style="margin: 0; font-size: 16px;">
                <strong>📅 Your leave is confirmed from<br>
                {{ \Carbon\Carbon::parse($leaveRequest->start_date)->format('M d') }} to 
                {{ \Carbon\Carbon::parse($leaveRequest->end_date)->format('M d, Y') }}</strong>
            </p>
        </div>
        
        <p style="margin-top: 20px;">Please ensure all your pending work is completed or delegated before your leave begins.</p>
        
        <p>Have a great time off!</p>
        
        <p>Best regards,<br>
        <strong>HR Department</strong></p>
    </div>
    
    <div class="footer">
        <p>This is an automated notification from Employee Leave Management System.</p>
        <p>&copy; {{ date('Y') }} Your Company Name. All rights reserved.</p>
    </div>
</body>
</html>