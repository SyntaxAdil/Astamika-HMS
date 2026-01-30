<?php
/**
 * ASTAMIKA HMS - Database Reset Script
 * Deletes all appointments and patients
 * USE WITH CAUTION!
 */

// ==================== DATABASE CONNECTION ====================
$mysqli = null;
$dbError = null;

try {
    $mysqli = new mysqli('localhost', 'root', '', 'astamika_hms');
    
    if ($mysqli->connect_error) {
        $dbError = 'Database connection failed: ' . $mysqli->connect_error;
        $mysqli = null;
    } else {
        $mysqli->set_charset('utf8mb4');
    }
} catch (Exception $e) {
    $dbError = 'Database error: ' . $e->getMessage();
    $mysqli = null;
}

// ==================== RESPONSE HELPER ====================
function sendResponse($success, $message, $data = null, $statusCode = 200) {
    http_response_code($statusCode);
    $response = [
        'success' => $success,
        'message' => $message
    ];
    if ($data !== null) {
        $response['data'] = $data;
    }
    echo json_encode($response, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

// ==================== CHECK CONNECTION ====================
if (!$mysqli) {
    sendResponse(false, $dbError ?: 'Database connection failed', null, 500);
}

// ==================== VALIDATE REQUEST ====================
$method = $_SERVER['REQUEST_METHOD'];
$action = isset($_GET['action']) ? trim($_GET['action']) : '';
$confirm = isset($_GET['confirm']) ? trim($_GET['confirm']) : '';

if ($method !== 'POST') {
    sendResponse(false, 'Only POST method allowed', null, 405);
}

if (!$action) {
    sendResponse(false, 'Missing action parameter', null, 400);
}

if ($confirm !== 'YES_DELETE_ALL') {
    sendResponse(false, 'Missing confirmation. Add ?confirm=YES_DELETE_ALL to proceed', null, 400);
}

// ==================== RESET FUNCTIONS ====================

function resetAppointments($mysqli) {
    try {
        // Delete all appointments
        $result = $mysqli->query("DELETE FROM appointments");
        if (!$result) {
            throw new Exception('Failed to delete appointments: ' . $mysqli->error);
        }
        
        $affectedRows = $mysqli->affected_rows;
        return $affectedRows;
    } catch (Exception $e) {
        throw $e;
    }
}

function resetPatients($mysqli) {
    try {
        // Delete all patients
        $result = $mysqli->query("DELETE FROM patients");
        if (!$result) {
            throw new Exception('Failed to delete patients: ' . $mysqli->error);
        }
        
        $affectedRows = $mysqli->affected_rows;
        return $affectedRows;
    } catch (Exception $e) {
        throw $e;
    }
}

function resetBoth($mysqli) {
    try {
        // First delete appointments (they reference patients)
        $appointmentCount = 0;
        $result = $mysqli->query("DELETE FROM appointments");
        if (!$result) {
            throw new Exception('Failed to delete appointments: ' . $mysqli->error);
        }
        $appointmentCount = $mysqli->affected_rows;
        
        // Then delete patients
        $patientCount = 0;
        $result = $mysqli->query("DELETE FROM patients");
        if (!$result) {
            throw new Exception('Failed to delete patients: ' . $mysqli->error);
        }
        $patientCount = $mysqli->affected_rows;
        
        return [
            'appointments' => $appointmentCount,
            'patients' => $patientCount
        ];
    } catch (Exception $e) {
        throw $e;
    }
}

// ==================== ROUTE HANDLER ====================

try {
    switch ($action) {
        case 'delete-appointments':
            $count = resetAppointments($mysqli);
            sendResponse(true, "Deleted $count appointments successfully", [
                'deleted' => $count,
                'type' => 'appointments'
            ]);
            break;
            
        case 'delete-patients':
            $count = resetPatients($mysqli);
            sendResponse(true, "Deleted $count patients successfully", [
                'deleted' => $count,
                'type' => 'patients'
            ]);
            break;
            
        case 'delete-all':
            $result = resetBoth($mysqli);
            sendResponse(true, 'Database reset successfully!', [
                'appointments_deleted' => $result['appointments'],
                'patients_deleted' => $result['patients']
            ]);
            break;
            
        default:
            sendResponse(false, 'Invalid action: ' . $action, null, 400);
    }
    
} catch (Exception $e) {
    sendResponse(false, 'Error: ' . $e->getMessage(), null, 500);
}

?>
