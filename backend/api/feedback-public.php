<?php
/**
 * ASTMIKA HMS - Public Feedback API (CORS Enabled)
 * Handles feedback submissions from public page
 */

// ==================== CORS HEADERS ====================
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Content-Type: application/json');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// ==================== DATABASE CONNECTION ====================
include_once('../config/database.php');

// ==================== HELPER FUNCTIONS ====================

/**
 * Send JSON response
 */
function sendResponse($success, $message, $data = null, $statusCode = 200) {
    http_response_code($statusCode);
    echo json_encode([
        'success' => $success,
        'message' => $message,
        'data' => $data
    ]);
    exit();
}

/**
 * Validate email
 */
function isValidEmail($email) {
    return filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
}

// ==================== ROUTE HANDLER ====================

$method = $_SERVER['REQUEST_METHOD'];
$action = isset($_GET['action']) ? $_GET['action'] : '';

if ($method === 'POST' && $action === 'submit') {
    submitFeedbackPublic($mysqli);
} elseif ($method === 'GET' && $action === 'list') {
    getFeedbackPublic($mysqli);
} else {
    sendResponse(false, 'Invalid endpoint', null, 400);
}

// ==================== FUNCTIONS ====================

/**
 * Submit feedback from public page
 */
function submitFeedbackPublic($mysqli) {
    // Get JSON input
    $input = json_decode(file_get_contents('php://input'), true);

    // Validate required fields
    if (!isset($input['name']) || !isset($input['email']) || !isset($input['message'])) {
        sendResponse(false, 'Missing required fields', null, 400);
    }

    // Extract and sanitize data
    $name = trim($input['name']);
    $email = trim($input['email']);
    $message = trim($input['message']);
    $rating = isset($input['rating']) ? intval($input['rating']) : 5;

    // Validate email
    if (!isValidEmail($email)) {
        sendResponse(false, 'Invalid email address', null, 400);
    }

    // Validate message length
    if (strlen($message) < 5 || strlen($message) > 1000) {
        sendResponse(false, 'Message must be between 5 and 1000 characters', null, 400);
    }

    // Validate rating
    if ($rating < 1 || $rating > 5) {
        $rating = 5;
    }

    try {
        // Check if feedback table exists, if not create it
        $tableCheckStmt = $mysqli->query("SHOW TABLES LIKE 'feedback'");
        
        if ($tableCheckStmt->num_rows == 0) {
            // Create feedback table if it doesn't exist
            $createTableSQL = "CREATE TABLE IF NOT EXISTS feedback (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                email VARCHAR(255) NOT NULL,
                message TEXT NOT NULL,
                rating INT DEFAULT 5,
                status VARCHAR(50) DEFAULT 'new',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_email (email),
                INDEX idx_created (created_at)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";
            
            if (!$mysqli->query($createTableSQL)) {
                sendResponse(false, 'Database error: ' . $mysqli->error, null, 500);
            }
        }

        // Insert feedback
        $stmt = $mysqli->prepare(
            "INSERT INTO feedback (name, email, message, rating, status, created_at) 
             VALUES (?, ?, ?, ?, 'new', NOW())"
        );

        if (!$stmt) {
            sendResponse(false, 'Database error: ' . $mysqli->error, null, 500);
        }

        $status = 'new';
        $stmt->bind_param('sssi', $name, $email, $message, $rating);

        if (!$stmt->execute()) {
            sendResponse(false, 'Failed to submit feedback: ' . $stmt->error, null, 500);
        }

        $feedbackId = $stmt->insert_id;
        $stmt->close();

        // Prepare response
        $responseData = [
            'feedbackId' => $feedbackId,
            'name' => $name,
            'email' => $email,
            'rating' => $rating,
            'status' => 'new'
        ];

        sendResponse(true, 'Feedback submitted successfully', $responseData, 201);

    } catch (Exception $e) {
        sendResponse(false, 'Error: ' . $e->getMessage(), null, 500);
    }
}

/**
 * Get feedback for public view (limited info)
 */
function getFeedbackPublic($mysqli) {
    try {
        // Check if table exists first
        $tableCheckStmt = $mysqli->query("SHOW TABLES LIKE 'feedback'");
        
        if ($tableCheckStmt->num_rows == 0) {
            sendResponse(true, 'No feedback available', []);
        }

        // Get approved/public feedback
        $stmt = $mysqli->prepare(
            "SELECT name, rating, message, created_at 
             FROM feedback 
             WHERE status IN ('approved', 'public')
             ORDER BY created_at DESC LIMIT 10"
        );

        if (!$stmt) {
            sendResponse(false, 'Database error', null, 500);
        }

        $stmt->execute();
        $result = $stmt->get_result();
        $feedbacks = [];

        while ($row = $result->fetch_assoc()) {
            $feedbacks[] = $row;
        }

        $stmt->close();
        sendResponse(true, 'Feedback retrieved', $feedbacks);

    } catch (Exception $e) {
        sendResponse(false, 'Error: ' . $e->getMessage(), null, 500);
    }
}

?>
