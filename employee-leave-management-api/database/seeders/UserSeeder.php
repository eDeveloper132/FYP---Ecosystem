<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Admin User
        User::create([
            'name' => 'Admin User',
            'email' => 'admin@example.com',
            'password' => Hash::make('password123'),
            'role' => 'admin',
            'department' => 'Management',
            'phone' => '0771234567',
        ]);

        // Employee Users
        $employees = [
            [
                'name' => 'Kasun Perera',
                'email' => 'kasun@example.com',
                'password' => Hash::make('password123'),
                'role' => 'employee',
                'department' => 'IT',
                'phone' => '0777654321',
            ],
            [
                'name' => 'Nimal Silva',
                'email' => 'nimal@example.com',
                'password' => Hash::make('password123'),
                'role' => 'employee',
                'department' => 'HR',
                'phone' => '0778765432',
            ],
            [
                'name' => 'Saman Fernando',
                'email' => 'saman@example.com',
                'password' => Hash::make('password123'),
                'role' => 'employee',
                'department' => 'Finance',
                'phone' => '0779876543',
            ],
        ];

        foreach ($employees as $employee) {
            User::create($employee);
        }
    }
}