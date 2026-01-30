<?php
/**
 * ASTAMIKA - Doctor Availability API
 * Returns doctor availability status from database
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST');
header('Access-Control-Allow-Headers: Content-Type');

$mysqli = new mysqli('localhost', 'root', '', 'astamika_hms');

if ($mysqli->connect_error) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Database connection failed',
        'data' => []
    ]);
    exit;
}

$mysqli->set_charset('utf8mb4');

$action = isset($_GET['action']) ? trim($_GET['action']) : 'list';

if ($action === 'list') {
    // Get all doctors with their status
    $query = "SELECT 
                d.id,
                d.first_name,
                d.last_name,
                d.email,
                d.phone,
                d.specialty,
                d.status
             FROM doctors d
             ORDER BY d.first_name ASC, d.last_name ASC";
    
    $result = $mysqli->query($query);
    
    if (!$result) {
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'message' => 'Query failed: ' . $mysqli->error,
            'data' => []
        ]);
        exit;
    }
    
    $doctors = [];
    while ($row = $result->fetch_assoc()) {
        $doctors[] = [
            'id' => $row['id'],
            'name' => trim($row['first_name'] . ' ' . $row['last_name']),
            'first_name' => $row['first_name'],
            'last_name' => $row['last_name'],
            'email' => $row['email'],
            'phone' => $row['phone'],
            'specialty' => $row['specialty'],
            'status' => strtolower($row['status']),
            'available' => (strtolower($row['status']) === 'active')
        ];
    }
    
    http_response_code(200);
    echo json_encode([
        'success' => true,
        'message' => 'Doctors retrieved successfully',
        'data' => $doctors
    ]);

} elseif ($action === 'update') {
    // Update doctor availability status
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!isset($input['doctor_id']) || !isset($input['status'])) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'message' => 'Missing required fields: doctor_id, status'
        ]);
        exit;
    }
    
    $doctorId = intval($input['doctor_id']);
    $status = strtolower($input['status']) === 'active' ? 'active' : 'inactive';
    
    $stmt = $mysqli->prepare("UPDATE doctors SET status = ? WHERE id = ?");
    if (!$stmt) {
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'message' => 'Database error: ' . $mysqli->error
        ]);
        exit;
    }
    
    $stmt->bind_param('si', $status, $doctorId);
    
    if (!$stmt->execute()) {
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'message' => 'Failed to update doctor: ' . $stmt->error
        ]);
        exit;
    }
    
    http_response_code(200);
    echo json_encode([
        'success' => true,
        'message' => 'Doctor status updated successfully',
        'data' => [
            'doctor_id' => $doctorId,
            'status' => $status
        ]
    ]);

} else {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'Invalid action'
    ]);
}

$mysqli->close();
?>
