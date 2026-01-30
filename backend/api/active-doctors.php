<?php
/**
 * ASTAMIKA - Active Doctors API
 * Returns count of active doctors from database
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

$mysqli = new mysqli('localhost', 'root', '', 'astamika_hms');

if ($mysqli->connect_error) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Database connection failed',
        'count' => 0
    ]);
    exit;
}

$mysqli->set_charset('utf8mb4');

// Get count of doctors with status = 'active'
$result = $mysqli->query("SELECT COUNT(*) as active_count FROM doctors WHERE status = 'active'");

if (!$result) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Query failed: ' . $mysqli->error,
        'count' => 0
    ]);
    exit;
}

$row = $result->fetch_assoc();
$activeCount = (int)$row['active_count'];

http_response_code(200);
echo json_encode([
    'success' => true,
    'message' => 'Active doctors count retrieved',
    'count' => $activeCount,
    'data' => [
        'total_active_doctors' => $activeCount
    ]
]);
?>
