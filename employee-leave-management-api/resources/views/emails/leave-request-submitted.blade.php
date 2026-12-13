<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>New Leave Request</title>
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
            background-color: #4F46E5;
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
        .info-box {
            background-color: white;
            padding: 15px;
            margin: 15px 0;
            border-left: 4px solid #4F46E5;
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
            background-color: #f3f4f6;
            padding: 15px;
            margin: 15px 0;
            border-radius: 4px;
            font-style: italic;
        }
        .footer {
            text-align: center;
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #e5e7eb;
            color: #6b7280;
            font-size: 12px;
        }
        .button {
            display: inline-block;
            padding: 12px 30px;
            margin: 20px 10px;
            background-color: #4F46E5;
            color: white;
            text-decoration: none;
            border-radius: 5px;
            font-weight: bold;
        }
        .button:hover {
            background-color: #4338CA;
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>📋 New Leave Request Submitted</h1>
    </div>
    
    <div class="content">
        <p>Hello Admin,</p>
        
        <p>A new leave request has been submitted and requires your review.</p>
        
        <div class="info-box">
            <h3 style="margin-top: 0; color: #4F46E5;">Employee Details</h3>
            <div class="info-row">
                <span class="label">Name:</span>
                <span class="value">{{ $leaveRequest->user->name }}</span>
            </div>
            <div class="info-row">
                <span class="label">Email:</span>
                <span class="value">{{ $leaveRequest->user->email }}</span>
            </div>
            <div class="info-row">
                <span class="label">Department:</span>
                <span class="value">{{ $leaveRequest->user->department ?? 'N/A' }}</span>
            </div>
        </div>
        
        <div class="info-box">
            <h3 style="margin-top: 0; color: #4F46E5;">Leave Request Details</h3>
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
                <span class="label">Status:</span>
                <span class="value" style="color: #f59e0b; font-weight: bold;">PENDING APPROVAL</span>
            </div>
        </div>
        
        <div class="reason-box">
            <strong>Reason:</strong><br>
            {{ $leaveRequest->reason }}
        </div>
        
        <p style="text-align: center; margin-top: 30px;">
            <strong>Please review this request at your earliest convenience.</strong>
        </p>
    </div>
    
    <div class="footer">
        <p>This is an automated notification from Employee Leave Management System.</p>
        <p>&copy; {{ date('Y') }} Your Company Name. All rights reserved.</p>
    </div>
</body>
</html>