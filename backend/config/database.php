<?php
/**
 * ASTMIKA Hospital Management System
 * Database Configuration File
 * PHP Version: 7.4+
 * MySQL Version: 5.6+
 */

// Database Configuration
define('DB_HOST', 'localhost');           // Infinity Free hosting default
define('DB_USER', 'root');                // Replace with your Infinity Free DB user
define('DB_PASSWORD', '');                // Replace with your Infinity Free DB password
define('DB_NAME', 'astamika_hms');        // Replace with your Infinity Free database name

// Connection timeout
define('DB_TIMEOUT', 5);

// Connection settings for Infinity Free hosting
$mysqli = new mysqli(DB_HOST, DB_USER, DB_PASSWORD, DB_NAME);

// Check connection
if ($mysqli->connect_error) {
    http_response_code(500);
    die(json_encode([
        'success' => false,
        'message' => 'Database connection failed: ' . $mysqli->connect_error
    ]));
}

// Set charset to UTF-8
$mysqli->set_charset('utf8mb4');

// Enable error reporting for development (disable in production)
// mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

?>
