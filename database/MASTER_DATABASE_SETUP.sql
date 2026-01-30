-- ============================================================================
-- ASTAMIKA HOSPITAL MANAGEMENT SYSTEM - MASTER DATABASE SETUP
-- Complete Database Creation and Fix Script
-- Version: 2.0 (Master Edition)
-- Date: December 14, 2025
-- ============================================================================
-- 
-- USAGE: -- Add sample admin user
INSERT INTO users (username, email, password_hash, full_name, role, status) VALUES
('admin', 'admin@hospital.com', '$2y$10$wD5i4.W9Ci4W1K4Z8F8o6OZLX6qC7C7C7C7C7C7C7C7C7C7C7C7C7C', 'Admin User', 'admin', 'active');

-- Add default system settings
INSERT INTO system_settings (setting_key, setting_value, setting_type, category, description, is_public) VALUES
('app_name', 'ASTAMIKA Hospital Management System', 'text', 'general', 'Application name', TRUE),
('app_version', '1.0.0', 'text', 'general', 'Application version', TRUE),
('hospital_name', 'ASTAMIKA Hospital', 'text', 'general', 'Hospital name', TRUE),
('module_billing_name', 'Billing', 'text', 'modules', 'Name of billing module in admin panel', FALSE),
('module_staff_name', 'Staff', 'text', 'modules', 'Name of staff module in admin panel', FALSE),
('module_inventory_name', 'Inventory', 'text', 'modules', 'Name of inventory module in admin panel', FALSE),
('module_patients_name', 'Patients', 'text', 'modules', 'Name of patients module in admin panel', FALSE),
('module_doctors_name', 'Doctors', 'text', 'modules', 'Name of doctors module in admin panel', FALSE),
('module_appointments_name', 'Appointments', 'text', 'modules', 'Name of appointments module in admin panel', FALSE),
('enable_billing', 'true', 'boolean', 'modules', 'Enable/disable billing module', FALSE),
('enable_staff', 'true', 'boolean', 'modules', 'Enable/disable staff module', FALSE),
('enable_inventory', 'true', 'boolean', 'modules', 'Enable/disable inventory module', FALSE);ort directly into phpMyAdmin or run in MySQL CLI
-- This file contains:
-- 1. Database creation (drops and recreates if exists)
-- 2. All tables with proper structure
-- 3. Column fixes for doctors table
-- 4. All relationships and indexes
-- 5. Sample data (optional)
--
-- IMPORTANT: This will DELETE existing data. Backup first!
--
-- ============================================================================

-- ============================================================================
-- STEP 1: DROP AND CREATE DATABASE
-- ============================================================================

DROP DATABASE IF EXISTS astamika_hms;
CREATE DATABASE astamika_hms CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE astamika_hms;

-- ============================================================================
-- PART 1: USERS & AUTHENTICATION TABLES
-- ============================================================================

CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(100) UNIQUE NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    phone VARCHAR(20),
    role ENUM('admin', 'doctor', 'staff', 'receptionist', 'accountant') DEFAULT 'staff',
    profile_image VARCHAR(255),
    status ENUM('active', 'inactive', 'suspended') DEFAULT 'active',
    last_login DATETIME,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_role (role),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
);

CREATE TABLE sessions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    session_token VARCHAR(255) UNIQUE NOT NULL,
    ip_address VARCHAR(45),
    user_agent TEXT,
    login_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_activity DATETIME DEFAULT CURRENT_TIMESTAMP,
    expires_at DATETIME NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_session_token (session_token),
    INDEX idx_expires_at (expires_at)
);

-- ============================================================================
-- PART 1a: SYSTEM SETTINGS TABLE
-- ============================================================================

CREATE TABLE system_settings (
    id INT PRIMARY KEY AUTO_INCREMENT,
    setting_key VARCHAR(100) UNIQUE NOT NULL,
    setting_value LONGTEXT,
    setting_type ENUM('text', 'number', 'boolean', 'json') DEFAULT 'text',
    category VARCHAR(50),
    description TEXT,
    is_public BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_setting_key (setting_key),
    INDEX idx_category (category)
);

-- ============================================================================
-- PART 2: DOCTORS TABLE - WITH ALL REQUIRED COLUMNS
-- ============================================================================

CREATE TABLE doctors (
    id INT PRIMARY KEY AUTO_INCREMENT,
    first_name VARCHAR(100) NULL,
    last_name VARCHAR(100) NULL,
    email VARCHAR(255) NULL,
    phone VARCHAR(20) NULL,
    specialty VARCHAR(100) NULL,
    qualification TEXT NULL,
    experience_years INT(3) NULL DEFAULT 0,
    image_url LONGTEXT NULL,
    status VARCHAR(50) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_specialty (specialty),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
);

-- Alternative doctor details table for additional info (optional)
CREATE TABLE doctor_schedules (
    id INT PRIMARY KEY AUTO_INCREMENT,
    doctor_id INT NOT NULL,
    day_of_week ENUM('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'),
    start_time TIME,
    end_time TIME,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE,
    INDEX idx_doctor_id (doctor_id)
);

-- ============================================================================
-- PART 3: PATIENTS TABLE
-- ============================================================================

CREATE TABLE patients (
    id INT PRIMARY KEY AUTO_INCREMENT,
    registration_number VARCHAR(50) UNIQUE NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100),
    email VARCHAR(150) UNIQUE,
    phone VARCHAR(20) NOT NULL,
    date_of_birth DATE,
    age INT,
    gender ENUM('Male', 'Female', 'Other') NOT NULL,
    blood_group ENUM('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'),
    address TEXT,
    city VARCHAR(50),
    state VARCHAR(50),
    postal_code VARCHAR(10),
    emergency_contact_name VARCHAR(100),
    emergency_contact_phone VARCHAR(20),
    allergies TEXT,
    medical_history TEXT,
    assigned_doctor_id INT,
    status ENUM('active', 'discharged', 'inactive') DEFAULT 'active',
    registration_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_visit DATETIME,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (assigned_doctor_id) REFERENCES doctors(id) ON DELETE SET NULL,
    INDEX idx_email (email),
    INDEX idx_phone (phone),
    INDEX idx_status (status),
    INDEX idx_registration_number (registration_number),
    INDEX idx_created_at (created_at)
);

-- ============================================================================
-- PART 4: APPOINTMENTS TABLE
-- ============================================================================

CREATE TABLE appointments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    appointment_number VARCHAR(50) UNIQUE NOT NULL,
    patient_id INT,
    doctor_id INT NOT NULL,
    appointment_date DATE NOT NULL,
    appointment_time TIME NOT NULL,
    reason_for_visit VARCHAR(255),
    status ENUM('pending', 'scheduled', 'completed', 'cancelled', 'no_show') DEFAULT 'pending',
    notes TEXT,
    pending_patient_name VARCHAR(255),
    pending_patient_email VARCHAR(255),
    pending_patient_phone VARCHAR(20),
    pending_patient_age INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE SET NULL,
    FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE,
    INDEX idx_patient_id (patient_id),
    INDEX idx_doctor_id (doctor_id),
    INDEX idx_appointment_date (appointment_date),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
);

-- ============================================================================
-- PART 5: BILLING & PAYMENT TABLES
-- ============================================================================

CREATE TABLE bills (
    id INT PRIMARY KEY AUTO_INCREMENT,
    bill_number VARCHAR(50) UNIQUE NOT NULL,
    patient_id INT NOT NULL,
    appointment_id INT,
    bill_date DATE NOT NULL,
    due_date DATE,
    amount_subtotal DECIMAL(12, 2) NOT NULL,
    discount_percentage DECIMAL(5, 2) DEFAULT 0.00,
    discount_amount DECIMAL(12, 2) DEFAULT 0.00,
    tax_percentage DECIMAL(5, 2) DEFAULT 5.00,
    tax_amount DECIMAL(12, 2),
    total_amount DECIMAL(12, 2) NOT NULL,
    payment_status ENUM('pending', 'partial', 'paid', 'overdue', 'cancelled') DEFAULT 'pending',
    payment_method ENUM('cash', 'card', 'check', 'bank_transfer', 'upi') DEFAULT 'cash',
    paid_amount DECIMAL(12, 2) DEFAULT 0.00,
    remaining_amount DECIMAL(12, 2),
    notes TEXT,
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
    FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE SET NULL,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_patient_id (patient_id),
    INDEX idx_bill_number (bill_number),
    INDEX idx_payment_status (payment_status),
    INDEX idx_bill_date (bill_date),
    INDEX idx_created_at (created_at)
);

CREATE TABLE payments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    bill_id INT NOT NULL,
    payment_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    amount DECIMAL(12, 2) NOT NULL,
    payment_method ENUM('cash', 'card', 'check', 'bank_transfer', 'upi') NOT NULL,
    transaction_id VARCHAR(100),
    reference_number VARCHAR(100),
    notes TEXT,
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (bill_id) REFERENCES bills(id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_bill_id (bill_id),
    INDEX idx_payment_date (payment_date)
);

-- ============================================================================
-- PART 6: STAFF MANAGEMENT TABLE
-- ============================================================================

CREATE TABLE staff (
    id INT PRIMARY KEY AUTO_INCREMENT,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100),
    email VARCHAR(150) UNIQUE,
    phone VARCHAR(20) NOT NULL,
    position VARCHAR(100) NOT NULL,
    department VARCHAR(100),
    hire_date DATE,
    salary DECIMAL(12, 2),
    status ENUM('active', 'inactive', 'on_leave', 'terminated') DEFAULT 'active',
    address TEXT,
    emergency_contact VARCHAR(100),
    emergency_contact_phone VARCHAR(20),
    user_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_position (position),
    INDEX idx_department (department),
    INDEX idx_status (status),
    INDEX idx_email (email)
);

-- ============================================================================
-- PART 6a: INVENTORY & SERVICES TABLES
-- ============================================================================

CREATE TABLE inventory (
    id INT PRIMARY KEY AUTO_INCREMENT,
    item_name VARCHAR(200) NOT NULL,
    category VARCHAR(100) NOT NULL,
    quantity INT NOT NULL DEFAULT 0,
    reorder_level INT DEFAULT 10,
    unit_price DECIMAL(10, 2) NOT NULL,
    supplier_id INT,
    location VARCHAR(100),
    expiry_date DATE,
    status ENUM('available', 'low_stock', 'out_of_stock', 'discontinued') DEFAULT 'available',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_category (category),
    INDEX idx_status (status),
    INDEX idx_item_name (item_name)
);

CREATE TABLE services (
    id INT PRIMARY KEY AUTO_INCREMENT,
    service_name VARCHAR(150) NOT NULL,
    description TEXT,
    category VARCHAR(100),
    base_price DECIMAL(10, 2) NOT NULL,
    status ENUM('active', 'inactive') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_category (category),
    INDEX idx_status (status)
);

-- ============================================================================
-- PART 7: FEEDBACK & RATINGS TABLE
-- ============================================================================

CREATE TABLE feedback (
    id INT PRIMARY KEY AUTO_INCREMENT,
    patient_id INT,
    doctor_id INT,
    appointment_id INT,
    rating INT CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE SET NULL,
    FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE SET NULL,
    FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE SET NULL,
    INDEX idx_doctor_id (doctor_id),
    INDEX idx_rating (rating),
    INDEX idx_submitted_at (submitted_at)
);

-- ============================================================================
-- PART 8: NOTIFICATIONS TABLE
-- ============================================================================

CREATE TABLE notifications (
    id INT PRIMARY KEY AUTO_INCREMENT,
    recipient_id INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    type ENUM('appointment', 'billing', 'system', 'feedback', 'alert') DEFAULT 'system',
    is_read BOOLEAN DEFAULT FALSE,
    related_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    read_at DATETIME,
    FOREIGN KEY (recipient_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_recipient_id (recipient_id),
    INDEX idx_is_read (is_read),
    INDEX idx_created_at (created_at)
);

-- ============================================================================
-- SAMPLE DATA (OPTIONAL) - UNCOMMENT TO POPULATE TEST DATA
-- ============================================================================

-- Add sample doctors
INSERT INTO doctors (first_name, last_name, email, phone, specialty, qualification, experience_years, status) VALUES
('Ahmed', 'Khan', 'ahmed@hospital.com', '01700000001', 'Cardiology', 'MBBS, MD Cardiology', 12, 'active'),
('Fatima', 'Rahman', 'fatima@hospital.com', '01700000002', 'Pediatrics', 'MBBS, MD Pediatrics', 8, 'active'),
('Hassan', 'Ali', 'hassan@hospital.com', '01700000003', 'Neurology', 'MBBS, MD Neurology', 15, 'active'),
('Ayesha', 'Begum', 'ayesha@hospital.com', '01700000004', 'Dermatology', 'MBBS, MD Dermatology', 6, 'active'),
('Mohammad', 'Hasan', 'mohammad@hospital.com', '01700000005', 'Orthopedics', 'MBBS, MD Orthopedics', 10, 'active'),
('Adil', 'Ahmed', 'adil@hospital.com', '01700000006', 'General Medicine', 'MBBS, MD General Medicine', 8, 'active'),
('Saima', 'Khan', 'saima@hospital.com', '01700000007', 'Gynecology', 'MBBS, MD Gynecology', 10, 'active'),
('Tamanna', 'Begum', 'tamanna@hospital.com', '01700000008', 'ENT', 'MBBS, MD ENT', 7, 'active'),
('Mong', 'Raj', 'mong@hospital.com', '01700000009', 'Surgery', 'MBBS, MD Surgery', 14, 'active');

-- Add sample admin user
INSERT INTO users (username, email, password_hash, full_name, role, status) VALUES
('admin', 'admin@hospital.com', '$2y$10$wD5i4.W9Ci4W1K4Z8F8o6OZLX6qC7C7C7C7C7C7C7C7C7C7C7C7C', 'Admin User', 'admin', 'active');

-- ============================================================================
-- VERIFICATION QUERIES (Run these to verify everything is set up correctly)
-- ============================================================================

-- Verify doctors table structure:
-- DESCRIBE doctors;

-- Verify all tables created:
-- SHOW TABLES;

-- Verify sample data:
-- SELECT COUNT(*) as total_doctors FROM doctors;
-- SELECT COUNT(*) as total_users FROM users;

-- ============================================================================
-- END OF MASTER DATABASE SETUP SCRIPT
-- ============================================================================
-- 
-- Next steps:
-- 1. Import this file into phpMyAdmin
-- 2. Run the SQL (should see "X queries executed successfully")
-- 3. Verify table structure: DESCRIBE doctors;
-- 4. Hard refresh browser: Ctrl+F5
-- 5. Test the application
--
-- If you encounter any errors:
-- - Check that astamika_hms database was selected
-- - Ensure MySQL/MariaDB is running
-- - Check XAMPP logs for specific error messages
-- - Try running queries one section at a time
--
-- ============================================================================
