<?php
/**
 * ASTMIKA HMS - Authentication API
 * Endpoints: /api/auth/login, /api/auth/logout, /api/auth/verify
 * CORS Enabled for admin login from local/remote sources
 */

// ==================== CORS HEADERS ====================
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Content-Type: application/json');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

include_once('../config/database.php');
include_once('../config/security.php');

// Get request method
$method = $_SERVER['REQUEST_METHOD'];

// Support both PATH_INFO and query parameter routing
$pathInfo = isset($_SERVER['PATH_INFO']) ? $_SERVER['PATH_INFO'] : '';
$path = $pathInfo !== '' ? explode('/', trim($pathInfo, '/')) : [];
$action = $path[2] ?? (isset($_GET['action']) ? trim($_GET['action']) : '');

// Main routing
if ($method === 'POST' && $action === 'login') {
    handleLogin($mysqli);
} elseif ($method === 'POST' && $action === 'logout') {
    handleLogout($mysqli);
} elseif ($method === 'GET' && $action === 'verify') {
    handleVerify($mysqli);
} else {
    sendResponse(false, 'Invalid action or method', null, 400);
}

/**
 * Handle User Login
 */
function handleLogin($mysqli) {
    $input = json_decode(file_get_contents('php://input'), true);
    
    // Validate input - support both username and email
    if ((!isset($input['username']) && !isset($input['email'])) || !isset($input['password'])) {
        sendResponse(false, 'Email/Username and password are required', null, 400);
    }
    
    $emailOrUsername = isset($input['email']) ? sanitizeInput($input['email']) : sanitizeInput($input['username']);
    $password = $input['password'];
    
    // Find user by username or email
    $stmt = $mysqli->prepare("
        SELECT id, username, email, password_hash, role, full_name, status, profile_image
        FROM users 
        WHERE (username = ? OR email = ?) AND status = 'active'
        LIMIT 1
    ");
    $stmt->bind_param('ss', $emailOrUsername, $emailOrUsername);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows === 0) {
        // Log failed attempt
        logAuditAction($mysqli, null, 'login_failed', 'auth', null);
        sendResponse(false, 'Invalid email/username or password', null, 401);
    }
    
    $user = $result->fetch_assoc();
    
    // Verify password
    if (!verifyPassword($password, $user['password_hash'])) {
        logAuditAction($mysqli, null, 'login_failed', 'auth', null);
        sendResponse(false, 'Invalid email/username or password', null, 401);
    }
    
    // Generate JWT token
    $secret = 'astmika_secret_key_change_in_production';
    $token = generateJWT([
        'id' => $user['id'],
        'username' => $user['username'],
        'email' => $user['email'],
        'role' => $user['role']
    ], $secret, 1440); // 24 hours
    
    // Update last login
    $stmt = $mysqli->prepare("UPDATE users SET last_login = NOW() WHERE id = ?");
    $stmt->bind_param('i', $user['id']);
    $stmt->execute();
    
    // Log successful login
    logAuditAction($mysqli, $user['id'], 'login_success', 'auth', null);
    
    // Prepare response
    $response = [
        'id' => $user['id'],
        'username' => $user['username'],
        'email' => $user['email'],
        'role' => $user['role'],
        'full_name' => $user['full_name'],
        'profile_image' => $user['profile_image'],
        'token' => $token
    ];
    
    sendResponse(true, 'Login successful', $response);
}

/**
 * Handle User Logout
 */
function handleLogout($mysqli) {
    $user = verifyAuth($mysqli);
    
    if (!$user) {
        sendResponse(false, 'Unauthorized', null, 401);
    }
    
    // Log logout action
    logAuditAction($mysqli, $user['id'], 'logout', 'auth', null);
    
    sendResponse(true, 'Logout successful');
}

/**
 * Verify current user session
 */
function handleVerify($mysqli) {
    $user = verifyAuth($mysqli);
    
    if (!$user) {
        sendResponse(false, 'Unauthorized', null, 401);
    }
    
    // Get additional user info
    $stmt = $mysqli->prepare("
        SELECT id, username, email, role, full_name, profile_image, last_login
        FROM users 
        WHERE id = ?
    ");
    $stmt->bind_param('i', $user['id']);
    $stmt->execute();
    $result = $stmt->get_result();
    $userData = $result->fetch_assoc();
    
    sendResponse(true, 'User verified', $userData);
}

/**
 * Log audit action (optional - table might not exist)
 */
function logAuditAction($mysqli, $userId, $action, $module, $recordId, $oldValues = null, $newValues = null) {
    // Check if audit_logs table exists
    $tableCheck = $mysqli->query("SHOW TABLES LIKE 'audit_logs'");
    if ($tableCheck && $tableCheck->num_rows === 0) {
        return; // Table doesn't exist, skip logging
    }
    
    $ipAddress = $_SERVER['REMOTE_ADDR'] ?? '';
    $userAgent = $_SERVER['HTTP_USER_AGENT'] ?? '';
    
    $stmt = $mysqli->prepare("
        INSERT INTO audit_logs (user_id, action, module, record_id, old_values, new_values, ip_address, user_agent)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ");
    
    if (!$stmt) {
        return; // Prepare failed
    }
    
    $oldValuesJson = $oldValues ? json_encode($oldValues) : null;
    $newValuesJson = $newValues ? json_encode($newValues) : null;
    
    $stmt->bind_param('issisiss', $userId, $action, $module, $recordId, $oldValuesJson, $newValuesJson, $ipAddress, $userAgent);
    $stmt->execute();
}

?>
