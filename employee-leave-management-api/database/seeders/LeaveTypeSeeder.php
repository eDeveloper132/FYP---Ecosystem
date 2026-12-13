<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\LeaveType;

class LeaveTypeSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $leaveTypes = [
            [
                'name' => 'Annual Leave',
                'days_allowed' => 14,
                'description' => 'Annual vacation leave that employees can take for rest and recreation.',
            ],
            [
                'name' => 'Sick Leave',
                'days_allowed' => 7,
                'description' => 'Leave for medical reasons or illness. Medical certificate may be required.',
            ],
            [
                'name' => 'Casual Leave',
                'days_allowed' => 5,
                'description' => 'Short-term leave for personal matters or emergencies.',
            ],
        ];

        foreach ($leaveTypes as $leaveType) {
            LeaveType::create($leaveType);
        }
    }
}
