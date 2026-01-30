<?php
/**
 * ASTAMIKA HMS - Get Doctors for Chatbot
 * Endpoint: /backend/get-doctors.php
 * This endpoint returns all active doctors from the database
 * in a format suitable for the chatbot's doctor filtering and display
 */

// Prevent any output before JSON
ob_start();
error_reporting(0);
ini_set('display_errors', 0);

require_once __DIR__ . '/config.php';

// Clear any previous output
ob_clean();

// Set headers
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Handle OPTIONS preflight request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

try {
    // Get database connection
    $pdo = getDBConnection();
    
    // Fetch all active doctors with their details
    $query = "
        SELECT 
            id,
            CONCAT(first_name, ' ', last_name) as name,
            first_name,
            last_name,
            email,
            phone,
            specialty as specialization,
            qualification,
            experience_years as experience,
            status
        FROM doctors 
        WHERE status = 'active'
        ORDER BY first_name, last_name
    ";
    
    $stmt = $pdo->query($query);
    $doctors = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Format response
    $response = [
        'success' => true,
        'count' => count($doctors),
        'doctors' => $doctors,
        'timestamp' => date('Y-m-d H:i:s')
    ];
    
    echo json_encode($response, JSON_UNESCAPED_UNICODE);
    exit;
    
} catch (PDOException $e) {
    ob_clean();
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => DEBUG_MODE ? 'Database Error: ' . $e->getMessage() : 'Failed to fetch doctors',
        'error' => DEBUG_MODE ? $e->getMessage() : null
    ]);
    exit;
    
} catch (Exception $e) {
    ob_clean();
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => DEBUG_MODE ? 'Error: ' . $e->getMessage() : 'An error occurred',
        'error' => DEBUG_MODE ? $e->getMessage() : null
    ]);
    exit;
}
?>
