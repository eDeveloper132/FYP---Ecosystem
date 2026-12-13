<?php

namespace App\Helpers;

use Carbon\Carbon;

class DateHelper
{
    /**
     * Calculate working days between two dates (excluding weekends)
     * 
     * @param string $startDate
     * @param string $endDate
     * @return int
     */
    public static function calculateWorkingDays($startDate, $endDate)
    {
        $start = Carbon::parse($startDate);
        $end = Carbon::parse($endDate);

        // If start date is after end date, return 0
        if ($start->gt($end)) {
            return 0;
        }

        $workingDays = 0;

        // Loop through each day from start to end
        while ($start->lte($end)) {
            // Check if day is not Saturday (6) or Sunday (0)
            if (!$start->isWeekend()) {
                $workingDays++;
            }
            $start->addDay();
        }

        return $workingDays;
    }

    /**
     * Check if a date is in the past
     * 
     * @param string $date
     * @return bool
     */
    public static function isPastDate($date)
    {
        return Carbon::parse($date)->isPast();
    }

    /**
     * Check if start date is before end date
     * 
     * @param string $startDate
     * @param string $endDate
     * @return bool
     */
    public static function isValidDateRange($startDate, $endDate)
    {
        $start = Carbon::parse($startDate);
        $end = Carbon::parse($endDate);

        return $start->lte($end);
    }
}