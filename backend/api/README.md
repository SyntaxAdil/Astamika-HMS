<?php
/**
 * ASTMIKA HMS API Configuration
 * Base path: /backend/api/
 */

define('API_VERSION', '1.0');
define('API_BASE_URL', 'http://yourdomain.com/backend/api');

// Available endpoints
$endpoints = [
    'authentication' => [
        'POST /auth/login' => 'User login',
        'POST /auth/logout' => 'User logout',
        'GET /auth/verify' => 'Verify current session'
    ],
    'staff' => [
        'GET /staff' => 'Get all staff members',
        'GET /staff/{id}' => 'Get specific staff member',
        'POST /staff/create' => 'Create new staff member (Admin only)',
        'PUT /staff/{id}' => 'Update staff member (Admin only)',
        'DELETE /staff/{id}' => 'Delete staff member (Admin only)'
    ],
    'doctors' => [
        'GET /doctors' => 'Get all doctors',
        'GET /doctors/{id}' => 'Get specific doctor',
        'POST /doctors/create' => 'Create new doctor (Admin only)',
        'PUT /doctors/{id}' => 'Update doctor (Admin only)',
        'DELETE /doctors/{id}' => 'Delete doctor (Admin only)',
        'GET /doctors/available-slots?date=YYYY-MM-DD&doctor_id={id}' => 'Get available appointment slots'
    ],
    'appointments' => [
        'GET /appointments' => 'Get all appointments',
        'GET /appointments/{id}' => 'Get specific appointment',
        'POST /appointments/book' => 'Book new appointment (Public)',
        'PUT /appointments/{id}' => 'Update appointment (Doctor/Admin)',
        'DELETE /appointments/{id}' => 'Cancel appointment (Doctor/Admin)'
    ],
    'bills' => [
        'GET /bills' => 'Get all bills',
        'GET /bills/{id}' => 'Get specific bill',
        'POST /bills/create' => 'Create new bill (Admin/Doctor)',
        'PUT /bills/{id}' => 'Update bill (Admin)',
        'DELETE /bills/{id}' => 'Delete bill (Admin only)'
    ],
    'users' => [
        'GET /users' => 'Get all users (Admin only)',
        'GET /users/{id}' => 'Get specific user',
        'POST /users/create' => 'Create new user (Admin only)',
        'PUT /users/{id}' => 'Update user profile',
        'PUT /users/{id}/password' => 'Change password',
        'DELETE /users/{id}' => 'Delete user (Admin only)'
    ]
];

// Response codes
$responseCodes = [
    200 => 'OK - Request successful',
    201 => 'Created - Resource created successfully',
    400 => 'Bad Request - Invalid input or missing fields',
    401 => 'Unauthorized - Authentication required',
    403 => 'Forbidden - Access denied (insufficient permissions)',
    404 => 'Not Found - Resource not found',
    500 => 'Internal Server Error'
];

?>
