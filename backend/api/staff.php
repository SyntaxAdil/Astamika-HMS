<?php
/**
 * ASTMIKA HMS - Staff Management API
 * Endpoints for CRUD operations on staff records
 */

include_once('../config/database.php');
include_once('../config/security.php');

// Verify authentication
$authUser = verifyAuth($mysqli);
if (!$authUser) {
    sendResponse(false, 'Unauthorized', null, 401);
}

// Check admin access for staff management
if ($authUser['role'] !== 'admin') {
    sendResponse(false, 'Access denied. Admin privileges required.', null, 403);
}

$method = $_SERVER['REQUEST_METHOD'];

// Safely handle PATH_INFO to avoid PHP notices being emitted before JSON output
$pathInfo = isset($_SERVER['PATH_INFO']) ? $_SERVER['PATH_INFO'] : '';
$path = $pathInfo !== '' ? explode('/', trim($pathInfo, '/')) : [];
$action = $path[2] ?? '';
$staffId = $path[3] ?? null;

// Route requests
if ($method === 'GET' && !$staffId) {
    getAllStaff($mysqli);
} elseif ($method === 'GET' && $staffId) {
    getStaffById($mysqli, $staffId);
} elseif ($method === 'POST' && $action === 'create') {
    createStaff($mysqli, $authUser);
} elseif ($method === 'PUT' && $staffId) {
    updateStaff($mysqli, $staffId, $authUser);
} elseif ($method === 'DELETE' && $staffId) {
    deleteStaff($mysqli, $staffId, $authUser);
} else {
    sendResponse(false, 'Invalid endpoint', null, 400);
}

/**
 * Get all staff members
 */
function getAllStaff($mysqli) {
    $stmt = $mysqli->prepare("
        SELECT 
            s.id, 
            s.user_id,
            u.first_name,
            u.last_name,
            u.email,
            u.phone,
            u.image_url,
            s.role_title,
            s.department,
            s.working_period,
            s.status,
            s.salary,
            s.joining_date,
            s.created_at,
            s.updated_at
        FROM staff s
        JOIN users u ON s.user_id = u.id
        ORDER BY s.created_at DESC
    ");
    
    $stmt->execute();
    $result = $stmt->get_result();
    $staff = [];
    
    while ($row = $result->fetch_assoc()) {
        $staff[] = $row;
    }
    
    sendResponse(true, 'Staff list retrieved', $staff);
}

/**
 * Get specific staff member
 */
function getStaffById($mysqli, $staffId) {
    $stmt = $mysqli->prepare("
        SELECT 
            s.*,
            u.username,
            u.email,
            u.first_name,
            u.last_name,
            u.phone,
            u.image_url
        FROM staff s
        JOIN users u ON s.user_id = u.id
        WHERE s.id = ?
    ");
    $stmt->bind_param('i', $staffId);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows === 0) {
        sendResponse(false, 'Staff member not found', null, 404);
    }
    
    $staff = $result->fetch_assoc();
    sendResponse(true, 'Staff member retrieved', $staff);
}

/**
 * Create new staff member
 */
function createStaff($mysqli, $authUser) {
    $input = json_decode(file_get_contents('php://input'), true);
    
    // Validate required fields
    $required = ['first_name', 'last_name', 'email', 'phone', 'role_title', 'department', 'working_period'];
    foreach ($required as $field) {
        if (empty($input[$field])) {
            sendResponse(false, "Field '$field' is required", null, 400);
        }
    }
    
    // Sanitize input
    $firstName = sanitizeInput($input['first_name']);
    $lastName = sanitizeInput($input['last_name']);
    $email = sanitizeInput($input['email']);
    $phone = sanitizeInput($input['phone']);
    $roleTitle = sanitizeInput($input['role_title']);
    $department = sanitizeInput($input['department']);
    $workingPeriod = sanitizeInput($input['working_period']);
    $status = sanitizeInput($input['status'] ?? 'active');
    $salary = floatval($input['salary'] ?? 0);
    $joiningDate = sanitizeInput($input['joining_date'] ?? date('Y-m-d'));
    $emergencyContact = sanitizeInput($input['emergency_contact'] ?? '');
    $emergencyPhone = sanitizeInput($input['emergency_phone'] ?? '');
    $address = sanitizeInput($input['address'] ?? '');
    $bio = sanitizeInput($input['bio'] ?? '');
    
    // Validate email and phone
    if (!isValidEmail($email)) {
        sendResponse(false, 'Invalid email format', null, 400);
    }
    
    if (!isValidPhone($phone)) {
        sendResponse(false, 'Invalid phone number', null, 400);
    }
    
    // Check if email already exists
    $stmt = $mysqli->prepare("SELECT id FROM users WHERE email = ?");
    $stmt->bind_param('s', $email);
    $stmt->execute();
    
    if ($stmt->get_result()->num_rows > 0) {
        sendResponse(false, 'Email already registered', null, 400);
    }
    
    // Generate default password and username
    $defaultPassword = generateDefaultPassword();
    $passwordHash = hashPassword($defaultPassword);
    $username = strtolower(str_replace(' ', '.', $firstName . '.' . $lastName)) . '.' . substr(uniqid(), -4);
    
    // Begin transaction
    $mysqli->begin_transaction();
    
    try {
        // Create user account
        $stmt = $mysqli->prepare("
            INSERT INTO users (username, email, password_hash, role, first_name, last_name, phone, status)
            VALUES (?, ?, ?, 'staff', ?, ?, ?, ?)
        ");
        
        $role = 'staff';
        $userStatus = 'active';
        $stmt->bind_param('sssssss', $username, $email, $passwordHash, $firstName, $lastName, $phone, $userStatus);
        
        if (!$stmt->execute()) {
            throw new Exception('Failed to create user account: ' . $stmt->error);
        }
        
        $userId = $mysqli->insert_id;
        
        // Create staff record
        $stmt = $mysqli->prepare("
            INSERT INTO staff (user_id, role_title, department, working_period, status, salary, joining_date, emergency_contact, emergency_phone, address, bio)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->bind_param('issssdsssss', $userId, $roleTitle, $department, $workingPeriod, $status, $salary, $joiningDate, $emergencyContact, $emergencyPhone, $address, $bio);
        
        if (!$stmt->execute()) {
            throw new Exception('Failed to create staff record: ' . $stmt->error);
        }
        
        $staffId = $mysqli->insert_id;
        
        // Log action
        logAuditAction($mysqli, $authUser['id'], 'staff_created', 'staff', $staffId, null, [
            'name' => "$firstName $lastName",
            'email' => $email,
            'department' => $department
        ]);
        
        $mysqli->commit();
        
        $response = [
            'id' => $staffId,
            'user_id' => $userId,
            'first_name' => $firstName,
            'last_name' => $lastName,
            'email' => $email,
            'phone' => $phone,
            'username' => $username,
            'default_password' => $defaultPassword,
            'role_title' => $roleTitle,
            'department' => $department,
            'working_period' => $workingPeriod,
            'message' => 'Staff member created. Default password: ' . $defaultPassword
        ];
        
        sendResponse(true, 'Staff member created successfully', $response, 201);
        
    } catch (Exception $e) {
        $mysqli->rollback();
        sendResponse(false, $e->getMessage(), null, 500);
    }
}

/**
 * Update staff member
 */
function updateStaff($mysqli, $staffId, $authUser) {
    $input = json_decode(file_get_contents('php://input'), true);
    
    // Get current staff data for audit
    $stmt = $mysqli->prepare("
        SELECT s.*, u.first_name, u.last_name, u.email, u.phone
        FROM staff s
        JOIN users u ON s.user_id = u.id
        WHERE s.id = ?
    ");
    $stmt->bind_param('i', $staffId);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows === 0) {
        sendResponse(false, 'Staff member not found', null, 404);
    }
    
    $oldData = $result->fetch_assoc();
    
    // Prepare update fields
    $updateFields = [];
    $params = [];
    $types = '';
    
    if (isset($input['first_name'])) {
        $updateFields[] = "u.first_name = ?";
        $params[] = sanitizeInput($input['first_name']);
        $types .= 's';
    }
    
    if (isset($input['last_name'])) {
        $updateFields[] = "u.last_name = ?";
        $params[] = sanitizeInput($input['last_name']);
        $types .= 's';
    }
    
    if (isset($input['phone'])) {
        $updateFields[] = "u.phone = ?";
        $params[] = sanitizeInput($input['phone']);
        $types .= 's';
    }
    
    if (isset($input['role_title'])) {
        $updateFields[] = "s.role_title = ?";
        $params[] = sanitizeInput($input['role_title']);
        $types .= 's';
    }
    
    if (isset($input['department'])) {
        $updateFields[] = "s.department = ?";
        $params[] = sanitizeInput($input['department']);
        $types .= 's';
    }
    
    if (isset($input['working_period'])) {
        $updateFields[] = "s.working_period = ?";
        $params[] = sanitizeInput($input['working_period']);
        $types .= 's';
    }
    
    if (isset($input['status'])) {
        $updateFields[] = "s.status = ?";
        $params[] = sanitizeInput($input['status']);
        $types .= 's';
    }
    
    if (isset($input['salary'])) {
        $updateFields[] = "s.salary = ?";
        $params[] = floatval($input['salary']);
        $types .= 'd';
    }
    
    if (isset($input['emergency_contact'])) {
        $updateFields[] = "s.emergency_contact = ?";
        $params[] = sanitizeInput($input['emergency_contact']);
        $types .= 's';
    }
    
    if (isset($input['emergency_phone'])) {
        $updateFields[] = "s.emergency_phone = ?";
        $params[] = sanitizeInput($input['emergency_phone']);
        $types .= 's';
    }
    
    if (isset($input['address'])) {
        $updateFields[] = "s.address = ?";
        $params[] = sanitizeInput($input['address']);
        $types .= 's';
    }
    
    if (empty($updateFields)) {
        sendResponse(false, 'No fields to update', null, 400);
    }
    
    // Add ID to params
    $params[] = $staffId;
    $types .= 'i';
    
    $sql = "UPDATE staff s JOIN users u ON s.user_id = u.id SET " . implode(', ', $updateFields) . " WHERE s.id = ?";
    
    $stmt = $mysqli->prepare($sql);
    $stmt->bind_param($types, ...$params);
    
    if (!$stmt->execute()) {
        sendResponse(false, 'Failed to update staff member', null, 500);
    }
    
    // Log action
    logAuditAction($mysqli, $authUser['id'], 'staff_updated', 'staff', $staffId, $oldData, $input);
    
    sendResponse(true, 'Staff member updated successfully');
}

/**
 * Delete staff member
 */
function deleteStaff($mysqli, $staffId, $authUser) {
    // Get staff data before deletion
    $stmt = $mysqli->prepare("SELECT user_id FROM staff WHERE id = ?");
    $stmt->bind_param('i', $staffId);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows === 0) {
        sendResponse(false, 'Staff member not found', null, 404);
    }
    
    $staffData = $result->fetch_assoc();
    $userId = $staffData['user_id'];
    
    // Begin transaction
    $mysqli->begin_transaction();
    
    try {
        // Delete staff record
        $stmt = $mysqli->prepare("DELETE FROM staff WHERE id = ?");
        $stmt->bind_param('i', $staffId);
        
        if (!$stmt->execute()) {
            throw new Exception('Failed to delete staff record');
        }
        
        // Delete associated user account
        $stmt = $mysqli->prepare("DELETE FROM users WHERE id = ? AND role = 'staff'");
        $stmt->bind_param('i', $userId);
        
        if (!$stmt->execute()) {
            throw new Exception('Failed to delete user account');
        }
        
        // Log action
        logAuditAction($mysqli, $authUser['id'], 'staff_deleted', 'staff', $staffId);
        
        $mysqli->commit();
        sendResponse(true, 'Staff member deleted successfully');
        
    } catch (Exception $e) {
        $mysqli->rollback();
        sendResponse(false, $e->getMessage(), null, 500);
    }
}

/**
 * Generate default password
 */
function generateDefaultPassword() {
    $length = 12;
    $characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%';
    $password = '';
    
    for ($i = 0; $i < $length; $i++) {
        $password .= $characters[random_int(0, strlen($characters) - 1)];
    }
    
    return $password;
}

/**
 * Log audit action
 */
function logAuditAction($mysqli, $userId, $action, $module, $recordId, $oldValues = null, $newValues = null) {
    $ipAddress = $_SERVER['REMOTE_ADDR'] ?? '';
    $userAgent = $_SERVER['HTTP_USER_AGENT'] ?? '';
    
    $stmt = $mysqli->prepare("
        INSERT INTO audit_logs (user_id, action, module, record_id, old_values, new_values, ip_address, user_agent)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ");
    
    $oldValuesJson = $oldValues ? json_encode($oldValues) : null;
    $newValuesJson = $newValues ? json_encode($newValues) : null;
    
    $stmt->bind_param('issisiss', $userId, $action, $module, $recordId, $oldValuesJson, $newValuesJson, $ipAddress, $userAgent);
    $stmt->execute();
}

?>
