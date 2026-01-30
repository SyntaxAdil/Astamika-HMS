<?php
/**
 * ASTMIKA HMS - Database Schema Setup
 * Run this file ONCE to initialize the database
 * Access via: http://yourdomain.com/backend/init/setup.php
 */

include_once('../config/database.php');

$errors = [];
$success = [];

// Function to execute SQL queries
function executeQuery($mysqli, $sql, $description) {
    global $errors, $success;
    
    if ($mysqli->query($sql)) {
        $success[] = "✓ " . $description;
    } else {
        $errors[] = "✗ " . $description . ": " . $mysqli->error;
    }
}

// Drop existing tables if they exist (for fresh setup)
// Uncomment if you want to reset everything
/*
$mysqli->query("DROP TABLE IF EXISTS appointments");
$mysqli->query("DROP TABLE IF EXISTS bills");
$mysqli->query("DROP TABLE IF EXISTS staff");
$mysqli->query("DROP TABLE IF EXISTS doctors");
$mysqli->query("DROP TABLE IF EXISTS users");
$mysqli->query("DROP TABLE IF EXISTS patients");
*/

// 1. Create Users Table
$usersTable = "CREATE TABLE IF NOT EXISTS users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin', 'doctor', 'staff', 'patient') NOT NULL DEFAULT 'patient',
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    phone VARCHAR(20),
    image_url VARCHAR(255),
    status ENUM('active', 'inactive', 'suspended') NOT NULL DEFAULT 'active',
    last_login TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_role (role),
    INDEX idx_status (status)
)";
executeQuery($mysqli, $usersTable, "Created users table");

// 2. Create Doctors Table
$doctorsTable = "CREATE TABLE IF NOT EXISTS doctors (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    specialty VARCHAR(100) NOT NULL,
    qualification VARCHAR(255),
    experience_years INT,
    consultation_fee DECIMAL(10, 2),
    available BOOLEAN DEFAULT TRUE,
    working_days VARCHAR(50),
    working_start_time TIME,
    working_end_time TIME,
    bio TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_doctor (user_id)
)";
executeQuery($mysqli, $doctorsTable, "Created doctors table");

// 3. Create Staff Table
$staffTable = "CREATE TABLE IF NOT EXISTS staff (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    role_title VARCHAR(100) NOT NULL,
    department VARCHAR(100),
    working_period VARCHAR(50),
    status ENUM('active', 'inactive', 'on_leave') NOT NULL DEFAULT 'active',
    salary DECIMAL(12, 2),
    contact_number VARCHAR(20),
    emergency_contact VARCHAR(100),
    emergency_phone VARCHAR(20),
    address TEXT,
    joining_date DATE,
    bio TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_staff (user_id),
    INDEX idx_department (department),
    INDEX idx_status (status)
)";
executeQuery($mysqli, $staffTable, "Created staff table");

// 4. Create Patients Table
$patientsTable = "CREATE TABLE IF NOT EXISTS patients (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT,
    patient_code VARCHAR(50) UNIQUE,
    full_name VARCHAR(100) NOT NULL,
    age INT,
    gender ENUM('Male', 'Female', 'Other'),
    blood_group VARCHAR(10),
    email VARCHAR(100),
    phone VARCHAR(20),
    address TEXT,
    medical_history TEXT,
    allergies TEXT,
    emergency_contact VARCHAR(100),
    emergency_phone VARCHAR(20),
    status ENUM('active', 'inactive', 'discharged') NOT NULL DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_status (status),
    INDEX idx_patient_code (patient_code)
)";
executeQuery($mysqli, $patientsTable, "Created patients table");

// 5. Create Appointments Table
$appointmentsTable = "CREATE TABLE IF NOT EXISTS appointments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    appointment_code VARCHAR(50) UNIQUE,
    patient_id INT NOT NULL,
    doctor_id INT NOT NULL,
    appointment_date DATE NOT NULL,
    appointment_time TIME NOT NULL,
    duration_minutes INT DEFAULT 30,
    reason_for_visit TEXT,
    status ENUM('scheduled', 'completed', 'cancelled', 'no_show') NOT NULL DEFAULT 'scheduled',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
    FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE,
    INDEX idx_appointment_date (appointment_date),
    INDEX idx_status (status)
)";
executeQuery($mysqli, $appointmentsTable, "Created appointments table");

// 6. Create Bills Table
$billsTable = "CREATE TABLE IF NOT EXISTS bills (
    id INT PRIMARY KEY AUTO_INCREMENT,
    bill_number VARCHAR(50) UNIQUE,
    patient_id INT NOT NULL,
    appointment_id INT,
    service_description VARCHAR(255),
    amount DECIMAL(12, 2) NOT NULL,
    discount_percentage DECIMAL(5, 2) DEFAULT 0,
    discount_amount DECIMAL(12, 2) DEFAULT 0,
    total_amount DECIMAL(12, 2) NOT NULL,
    tax_percentage DECIMAL(5, 2) DEFAULT 0,
    tax_amount DECIMAL(12, 2) DEFAULT 0,
    payment_status ENUM('pending', 'partial', 'paid', 'cancelled') NOT NULL DEFAULT 'pending',
    payment_method ENUM('cash', 'card', 'cheque', 'bank_transfer', 'insurance') DEFAULT 'pending',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
    FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE SET NULL,
    INDEX idx_bill_number (bill_number),
    INDEX idx_payment_status (payment_status)
)";
executeQuery($mysqli, $billsTable, "Created bills table");

// 7. Create Schedules Table
$schedulesTable = "CREATE TABLE IF NOT EXISTS schedules (
    id INT PRIMARY KEY AUTO_INCREMENT,
    doctor_id INT NOT NULL,
    day_of_week VARCHAR(10) NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    max_appointments INT DEFAULT 10,
    break_start TIME,
    break_end TIME,
    is_available BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE,
    UNIQUE KEY unique_schedule (doctor_id, day_of_week)
)";
executeQuery($mysqli, $schedulesTable, "Created schedules table");

// 8. Create Audit Log Table
$auditLogTable = "CREATE TABLE IF NOT EXISTS audit_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT,
    action VARCHAR(100),
    module VARCHAR(50),
    record_id INT,
    old_values JSON,
    new_values JSON,
    ip_address VARCHAR(50),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_action (action),
    INDEX idx_module (module)
)";
executeQuery($mysqli, $auditLogTable, "Created audit_logs table");

// 9. Create Demo Admin Account
// Username: admin | Password: admin@123
$demoAdminPassword = password_hash('admin@123', PASSWORD_BCRYPT, ['cost' => 12]);
$adminInsert = "INSERT IGNORE INTO users (username, email, password_hash, role, first_name, last_name, phone, status)
    VALUES ('admin', 'admin@astmika.com', '$demoAdminPassword', 'admin', 'Admin', 'User', '0300-0000000', 'active')";
executeQuery($mysqli, $adminInsert, "Created demo admin account (admin@123)");

// 10. Create Sample Doctors
$sampleDoctors = [
    ['user_id' => 2, 'name' => 'Dr. Ahmed Khan', 'email' => 'ahmed@astmika.com'],
    ['user_id' => 3, 'name' => 'Dr. Fatima Ali', 'email' => 'fatima@astmika.com'],
    ['user_id' => 4, 'name' => 'Dr. Sarah Johnson', 'email' => 'sarah@astmika.com']
];

foreach ($sampleDoctors as $doctor) {
    $password = password_hash('doctor@123', PASSWORD_BCRYPT, ['cost' => 12]);
    $names = explode(' ', $doctor['name']);
    
    $stmt = $mysqli->prepare("INSERT IGNORE INTO users (username, email, password_hash, role, first_name, last_name, status)
        VALUES (?, ?, ?, 'doctor', ?, ?, 'active')");
    $stmt->bind_param('sssss', $doctor['email'], $doctor['email'], $password, $names[1], $names[2]);
    $stmt->execute();
    
    // Get inserted user ID
    $userId = $mysqli->insert_id;
    if ($userId > 0) {
        $insertDoctor = "INSERT IGNORE INTO doctors (user_id, specialty, qualification, experience_years, available)
            VALUES ($userId, 'General', 'MBBS', 5, TRUE)";
        executeQuery($mysqli, $insertDoctor, "Created sample doctor: " . $doctor['name']);
    }
}

?>
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>ASTMIKA HMS - Database Setup</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .container { max-width: 800px; margin: 0 auto; }
        .success { color: green; padding: 10px; margin: 5px 0; }
        .error { color: red; padding: 10px; margin: 5px 0; }
        h1 { color: #0f766e; }
        .demo-credentials { background: #f0f8f7; padding: 15px; border-radius: 5px; margin-top: 20px; }
        code { background: #f4f4f4; padding: 2px 5px; }
    </style>
</head>
<body>
    <div class="container">
        <h1>ASTMIKA Hospital Management System - Database Setup</h1>
        <p>Database initialization in progress...</p>
        
        <?php if (!empty($success)): ?>
            <h2>✓ Success Messages:</h2>
            <?php foreach ($success as $msg): ?>
                <div class="success"><?php echo $msg; ?></div>
            <?php endforeach; ?>
        <?php endif; ?>
        
        <?php if (!empty($errors)): ?>
            <h2>✗ Errors:</h2>
            <?php foreach ($errors as $msg): ?>
                <div class="error"><?php echo $msg; ?></div>
            <?php endforeach; ?>
        <?php endif; ?>
        
        <div class="demo-credentials">
            <h3>Demo Credentials for Testing:</h3>
            <p><strong>Admin Account:</strong><br>
                Username: <code>admin</code><br>
                Password: <code>admin@123</code>
            </p>
            <p><strong>Doctor Accounts:</strong><br>
                Username: <code>ahmed@astmika.com</code> or <code>fatima@astmika.com</code><br>
                Password: <code>doctor@123</code>
            </p>
            <p style="color: red;"><strong>⚠️ IMPORTANT:</strong> Delete this file (setup.php) after first run for security!</p>
        </div>
    </div>
</body>
</html>
