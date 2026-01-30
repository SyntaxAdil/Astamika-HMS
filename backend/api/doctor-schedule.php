<?php
/**
 * ASTAMIKA - Doctor Schedule API
 * Handles retrieving and saving doctor schedules
 */

// Prevent any output before JSON
ob_start();

// Error handling - ensure JSON response even on error
set_error_handler(function($errno, $errstr, $errfile, $errline) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'PHP Error: ' . $errstr
    ]);
    exit;
});

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST');
header('Access-Control-Allow-Headers: Content-Type');

$mysqli = new mysqli('localhost', 'root', '', 'astamika_hms');

if ($mysqli->connect_error) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Database connection failed: ' . $mysqli->connect_error
    ]);
    exit;
}

$mysqli->set_charset('utf8mb4');

// Clear output buffer to ensure clean JSON
ob_end_clean();

$action = isset($_GET['action']) ? trim($_GET['action']) : 'list';

if ($action === 'list') {
    // Get all doctors
    $query = "SELECT 
                d.id,
                d.first_name,
                d.last_name,
                d.specialty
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
            'specialty' => $row['specialty']
        ];
    }
    
    http_response_code(200);
    echo json_encode([
        'success' => true,
        'message' => 'Doctors retrieved successfully',
        'data' => $doctors
    ]);

} elseif ($action === 'get-schedule') {
    // Get schedules for all doctors or specific doctor
    $doctorId = isset($_GET['doctor_id']) ? intval($_GET['doctor_id']) : null;
    
    $query = "SELECT 
                d.id,
                d.first_name,
                d.last_name,
                d.specialty,
                ds.day_of_week,
                ds.start_time,
                ds.end_time
             FROM doctors d
             LEFT JOIN doctor_schedules ds ON d.id = ds.doctor_id";
    
    if ($doctorId) {
        $query .= " WHERE d.id = " . intval($doctorId);
    }
    
    $query .= " ORDER BY d.first_name ASC, d.last_name ASC, 
                FIELD(ds.day_of_week, 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday')";
    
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
    $doctorMap = [];
    
    while ($row = $result->fetch_assoc()) {
        $docId = $row['id'];
        
        if (!isset($doctorMap[$docId])) {
            $doctorMap[$docId] = [
                'id' => $docId,
                'name' => trim($row['first_name'] . ' ' . $row['last_name']),
                'specialty' => $row['specialty'],
                'schedule' => []
            ];
        }
        
        if ($row['day_of_week']) {
            $doctorMap[$docId]['schedule'][$row['day_of_week']] = [
                'start_time' => $row['start_time'],
                'end_time' => $row['end_time']
            ];
        }
    }
    
    $doctors = array_values($doctorMap);
    
    http_response_code(200);
    echo json_encode([
        'success' => true,
        'message' => 'Schedules retrieved successfully',
        'data' => $doctors
    ]);

} elseif ($action === 'save-schedule') {
    // Save or update doctor schedule
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!isset($input['doctor_id']) || !isset($input['schedules'])) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'message' => 'Missing required fields: doctor_id, schedules'
        ]);
        exit;
    }
    
    $doctorId = intval($input['doctor_id']);
    $schedules = $input['schedules']; // Array of {day: time_range}
    
    try {
        // Start transaction
        $mysqli->begin_transaction();
        
        // Delete existing schedules for this doctor
        $deleteStmt = $mysqli->prepare("DELETE FROM doctor_schedules WHERE doctor_id = ?");
        $deleteStmt->bind_param('i', $doctorId);
        $deleteStmt->execute();
        
        // Insert new schedules
        $insertStmt = $mysqli->prepare(
            "INSERT INTO doctor_schedules (doctor_id, day_of_week, start_time, end_time) 
             VALUES (?, ?, ?, ?)"
        );
        
        $days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
        
        foreach ($schedules as $day => $timeRange) {
            if (in_array($day, $days) && !empty($timeRange)) {
                // Parse time range (format: "09:00 - 17:00")
                if (strpos($timeRange, '-') !== false) {
                    list($startTime, $endTime) = array_map('trim', explode('-', $timeRange));
                } else {
                    $startTime = $timeRange;
                    $endTime = $timeRange;
                }
                
                $insertStmt->bind_param('isss', $doctorId, $day, $startTime, $endTime);
                $insertStmt->execute();
            }
        }
        
        // Commit transaction
        $mysqli->commit();
        
        http_response_code(200);
        echo json_encode([
            'success' => true,
            'message' => 'Schedule saved successfully',
            'data' => [
                'doctor_id' => $doctorId
            ]
        ]);
        
    } catch (Exception $e) {
        $mysqli->rollback();
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'message' => 'Error saving schedule: ' . $e->getMessage()
        ]);
    }

} else {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'Invalid action'
    ]);
}

$mysqli->close();
?>
