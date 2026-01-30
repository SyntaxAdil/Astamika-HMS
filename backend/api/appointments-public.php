<?php
/**
 * ASTAMIKA HMS - Public Appointments API (CORS Enabled)
 * Handles appointment list and bookings from public page
 * Database: astamika_hms
 */

// Set error reporting FIRST before headers
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Clear any previous output
if (ob_get_level()) {
    ob_clean();
}

// ==================== CORS HEADERS ====================
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Content-Type: application/json; charset=utf-8');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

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

// ==================== HELPER FUNCTIONS ====================

function sendJsonResponse($success, $message, $data = null, $statusCode = 200) {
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

function isValidEmail($email) {
    return filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
}

function isValidPhone($phone) {
    return !empty($phone) && strlen($phone) >= 10;
}

// ==================== ROUTE HANDLER ====================

if (!$mysqli) {
    sendJsonResponse(false, $dbError ?: 'Database connection failed', null, 500);
}

$method = $_SERVER['REQUEST_METHOD'];
$action = isset($_GET['action']) ? trim($_GET['action']) : '';

switch ($action) {
    case 'list':
        if ($method === 'GET') {
            getAppointmentsPublic($mysqli);
        } else {
            sendJsonResponse(false, 'Invalid method for list action', null, 405);
        }
        break;
    case 'book':
        if ($method === 'POST') {
            bookAppointmentPublic($mysqli);
        } else {
            sendJsonResponse(false, 'Invalid method for book action', null, 405);
        }
        break;
    default:
        sendJsonResponse(false, 'Invalid action parameter', null, 400);
}


// ==================== API FUNCTIONS ====================

/**
 * Get appointments for public view
 */
function getAppointmentsPublic($mysqli) {
    try {
        // Query using correct columns from database - EXCLUDE CANCELLED
        // Use COALESCE to show pending_patient_name if patient_name is empty/null
        $query = "SELECT 
                    a.id,
                    a.appointment_number,
                    a.appointment_date,
                    a.appointment_time,
                    a.status,
                    a.reason_for_visit,
                    COALESCE(NULLIF(CONCAT(COALESCE(p.first_name, ''), ' ', COALESCE(p.last_name, '')), ' '), a.pending_patient_name, 'Unknown Patient') as patient_name,
                    COALESCE(p.phone, a.pending_patient_phone, '') as patient_phone,
                    COALESCE(p.email, a.pending_patient_email, '') as patient_email,
                    a.patient_id,
                    COALESCE(CONCAT(COALESCE(d.first_name, ''), ' ', COALESCE(d.last_name, '')), 'Unknown Doctor') as doctor_name,
                    a.doctor_id,
                    a.pending_patient_name,
                    a.pending_patient_email,
                    a.pending_patient_phone,
                    a.pending_patient_age
                 FROM appointments a
                 LEFT JOIN patients p ON a.patient_id = p.id
                 LEFT JOIN doctors d ON a.doctor_id = d.id
                 WHERE a.status IS NULL OR a.status != 'cancelled'
                 ORDER BY a.appointment_date DESC, a.appointment_time DESC
                 LIMIT 200";
        
        $result = $mysqli->query($query);
        
        if (!$result) {
            sendJsonResponse(false, 'Query error: ' . $mysqli->error, null, 500);
        }
        
        $appointments = [];
        
        while ($row = $result->fetch_assoc()) {
            // Format time for display
            if (!empty($row['appointment_time']) && $row['appointment_time'] !== '00:00:00') {
                $row['appointment_time'] = substr($row['appointment_time'], 0, 5); // HH:MM format
            } else {
                $row['appointment_time'] = 'N/A';
            }
            
            $appointments[] = $row;
        }
        
        sendJsonResponse(true, 'Appointments retrieved successfully', $appointments);
        
    } catch (Exception $e) {
        sendJsonResponse(false, 'Error: ' . $e->getMessage(), null, 500);
    }
}

/**
 * Book appointment from public page
 */
function bookAppointmentPublic($mysqli) {
    try {
        // Get JSON input
        $jsonInput = file_get_contents('php://input');
        $input = json_decode($jsonInput, true);
        
        // Log everything for debugging
        error_log('========== BOOKING REQUEST ==========');
        error_log('Raw JSON Input: ' . $jsonInput);
        error_log('Decoded Input: ' . json_encode($input));
        
        if (!is_array($input)) {
            error_log('ERROR: Input is not array: ' . gettype($input));
            sendJsonResponse(false, 'Invalid JSON input', null, 400);
        }
        
        error_log('✅ Input decoded successfully');
        
        // Required fields
        $required = ['patientName', 'patientEmail', 'patientPhone', 'appointmentDate', 'appointmentTime'];
        foreach ($required as $field) {
            if (empty($input[$field])) {
                error_log("ERROR: Missing required field: $field");
                sendJsonResponse(false, "Missing required field: $field", null, 400);
            }
        }
        
        // Extract and sanitize
        $patientName = trim($input['patientName']);
        $patientEmail = trim($input['patientEmail']);
        $patientPhone = trim($input['patientPhone']);
        $patientAge = isset($input['patientAge']) ? intval($input['patientAge']) : null;
        $appointmentDate = trim($input['appointmentDate']);
        $appointmentTime = trim($input['appointmentTime']);
        
        // Handle doctorId - can be string or integer
        $doctorId = null;
        if (!empty($input['doctorId'])) {
            $doctorId = is_numeric($input['doctorId']) ? intval($input['doctorId']) : $input['doctorId'];
        }
        
        $reasonVisit = isset($input['reasonVisit']) ? trim($input['reasonVisit']) : '';
        
        error_log("Patient: $patientName, Email: $patientEmail, Phone: $patientPhone");
        error_log("Doctor ID: $doctorId (Type: " . gettype($doctorId) . "), Date: $appointmentDate, Time: $appointmentTime");
        
        // Validate
        if (!isValidEmail($patientEmail)) {
            error_log("ERROR: Invalid email: $patientEmail");
            sendJsonResponse(false, 'Invalid email address', null, 400);
        }
        
        if (!isValidPhone($patientPhone)) {
            error_log("ERROR: Invalid phone: $patientPhone");
            sendJsonResponse(false, 'Invalid phone number', null, 400);
        }
        
        // Validate date (YYYY-MM-DD)
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $appointmentDate)) {
            error_log("ERROR: Invalid date format: $appointmentDate");
            sendJsonResponse(false, 'Invalid date format (use YYYY-MM-DD)', null, 400);
        }
        
        // Validate time (HH:MM)
        if (!preg_match('/^\d{2}:\d{2}$/', $appointmentTime)) {
            error_log("ERROR: Invalid time format: $appointmentTime");
            sendJsonResponse(false, 'Invalid time format (use HH:MM)', null, 400);
        }
        
        error_log('✅ All validations passed');
        
        // FOR PENDING APPOINTMENTS: DON'T CREATE PATIENT YET
        // Store patient info in appointment's pending_patient_* columns
        // Patient will be created only when admin approves the appointment
        
        $patientId = null; // NULL for pending appointments
        
        error_log("ℹ️  Pending appointment - storing patient info without creating patient record");
        error_log("Patient Info: Name=$patientName, Email=$patientEmail, Phone=$patientPhone, Age=$patientAge");
        
        // Generate appointment number
        $appointmentNumber = 'APT-' . date('YmdHis') . '-' . strtoupper(substr(uniqid(), -4));
        
        error_log("Creating pending appointment: Number=$appointmentNumber, Patient=PENDING, Doctor=$doctorId");
        
        // Insert appointment with NULL patient_id (for pending approval)
        // Store patient info in pending_patient_* columns
        // Doctor_id can be NULL if not selected
        if ($doctorId !== null) {
            $aptStmt = $mysqli->prepare(
                "INSERT INTO appointments (appointment_number, patient_id, doctor_id, appointment_date, appointment_time, status, reason_for_visit, pending_patient_name, pending_patient_email, pending_patient_phone, pending_patient_age, created_at) 
                 VALUES (?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, NOW())"
            );
            
            if (!$aptStmt) {
                error_log('❌ Prepare failed: ' . $mysqli->error);
                sendJsonResponse(false, 'Database error: ' . $mysqli->error, null, 500);
            }
            
            // Bind: s(appointment_number), i(patient_id), i(doctor_id), s(appointment_date), s(appointment_time), s(reason_for_visit), s(pending_patient_name), s(pending_patient_email), s(pending_patient_phone), i(pending_patient_age)
            $aptStmt->bind_param('siissssssi', $appointmentNumber, $patientId, $doctorId, $appointmentDate, $appointmentTime, $reasonVisit, $patientName, $patientEmail, $patientPhone, $patientAge);
        } else {
            // No doctor selected
            $aptStmt = $mysqli->prepare(
                "INSERT INTO appointments (appointment_number, patient_id, appointment_date, appointment_time, status, reason_for_visit, pending_patient_name, pending_patient_email, pending_patient_phone, pending_patient_age, created_at) 
                 VALUES (?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, NOW())"
            );
            
            if (!$aptStmt) {
                error_log('❌ Prepare failed: ' . $mysqli->error);
                sendJsonResponse(false, 'Database error: ' . $mysqli->error, null, 500);
            }
            
            // Bind: s(appointment_number), i(patient_id), s(appointment_date), s(appointment_time), s(reason_for_visit), s(pending_patient_name), s(pending_patient_email), s(pending_patient_phone), i(pending_patient_age)
            $aptStmt->bind_param('siisssssi', $appointmentNumber, $patientId, $appointmentDate, $appointmentTime, $reasonVisit, $patientName, $patientEmail, $patientPhone, $patientAge);
        }
        
        if (!$aptStmt->execute()) {
            error_log('❌ Execute failed: ' . $aptStmt->error);
            sendJsonResponse(false, 'Failed to book appointment: ' . $aptStmt->error, null, 500);
        }
        
        error_log('✅ Appointment created successfully');
        
        $appointmentId = $aptStmt->insert_id;
        $aptStmt->close();
        
        error_log('========== BOOKING SUCCESS ==========');
        
        // Return success with 'pending' status
        sendJsonResponse(true, 'Appointment booked successfully! Admin will confirm your appointment.', [
            'appointmentId' => $appointmentId,
            'appointmentNumber' => $appointmentNumber,
            'patientId' => $patientId,
            'date' => $appointmentDate,
            'time' => $appointmentTime,
            'status' => 'pending'
        ], 201);
        
    } catch (Exception $e) {
        sendJsonResponse(false, 'Error: ' . $e->getMessage(), null, 500);
    }
}

?>
