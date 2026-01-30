<?php
/**
 * Security & Authentication Helper Functions
 */

// Enable secure session handling
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// Security headers
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: SAMEORIGIN');
header('X-XSS-Protection: 1; mode=block');
header('Referrer-Policy: strict-origin-when-cross-origin');

// CORS headers (adjust for your domain)
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Content-Type: application/json; charset=utf-8');

/**
 * Hash password using PHP's built-in password_hash
 * Equivalent to bcrypt with cost parameter 12
 */
function hashPassword($password) {
    return password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);
}

/**
 * Verify password against hash
 */
function verifyPassword($password, $hash) {
    return password_verify($password, $hash);
}

/**
 * Generate secure JWT token
 */
function generateJWT($payload, $secret, $expiryMinutes = 1440) {
    $header = base64UrlEncode(json_encode(['alg' => 'HS256', 'typ' => 'JWT']));
    $issuedAt = time();
    $expire = $issuedAt + ($expiryMinutes * 60);
    
    $payload['iat'] = $issuedAt;
    $payload['exp'] = $expire;
    
    $encodedPayload = base64UrlEncode(json_encode($payload));
    
    $signature = base64UrlEncode(
        hash_hmac('sha256', "{$header}.{$encodedPayload}", $secret, true)
    );
    
    return "{$header}.{$encodedPayload}.{$signature}";
}

/**
 * Verify JWT token
 */
function verifyJWT($token, $secret) {
    $parts = explode('.', $token);
    
    if (count($parts) !== 3) {
        return false;
    }
    
    list($header, $payload, $signature) = $parts;
    
    // Verify signature
    $expectedSignature = base64UrlEncode(
        hash_hmac('sha256', "{$header}.{$payload}", $secret, true)
    );
    
    if (!hash_equals($signature, $expectedSignature)) {
        return false;
    }
    
    // Decode and verify expiry
    $decodedPayload = json_decode(base64_decode(strtr($payload, '-_', '+/')), true);
    
    if ($decodedPayload['exp'] < time()) {
        return false;
    }
    
    return $decodedPayload;
}

/**
 * Base64 URL encode (for JWT)
 */
function base64UrlEncode($data) {
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

/**
 * Get Bearer token from Authorization header
 */
function getBearerToken() {
    $headers = getallheaders();
    
    if (isset($headers['Authorization'])) {
        if (preg_match('/Bearer\s+(.+)/', $headers['Authorization'], $matches)) {
            return $matches[1];
        }
    }
    
    return null;
}

/**
 * Verify user session/token
 */
function verifyAuth($mysqli) {
    $token = getBearerToken();
    
    if (!$token) {
        return false;
    }
    
    $secret = 'astmika_secret_key_change_in_production';
    $decoded = verifyJWT($token, $secret);
    
    if (!$decoded) {
        return false;
    }
    
    // Verify user still exists in database
    $stmt = $mysqli->prepare("SELECT id, role FROM users WHERE id = ? AND status = 'active'");
    $stmt->bind_param('i', $decoded['id']);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows === 0) {
        return false;
    }
    
    $user = $result->fetch_assoc();
    return $decoded;
}

/**
 * Sanitize input
 */
function sanitizeInput($input) {
    if (is_array($input)) {
        return array_map('sanitizeInput', $input);
    }
    return trim(htmlspecialchars($input, ENT_QUOTES, 'UTF-8'));
}

/**
 * Validate email
 */
function isValidEmail($email) {
    return filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
}

/**
 * Validate phone (international format)
 */
function isValidPhone($phone) {
    $phone = preg_replace('/\D/', '', $phone);
    return strlen($phone) >= 10 && strlen($phone) <= 15;
}

/**
 * Generate unique ID
 */
function generateUniqueID($prefix = '') {
    return $prefix . strtoupper(uniqid() . bin2hex(random_bytes(4)));
}

/**
 * API Response Helper
 */
function sendResponse($success, $message, $data = null, $statusCode = 200) {
    http_response_code($statusCode);
    
    $response = [
        'success' => $success,
        'message' => $message
    ];
    
    if ($data !== null) {
        $response['data'] = $data;
    }
    
    echo json_encode($response);
    exit;
}

?>
