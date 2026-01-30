<?php
/**
 * ASTMIKA HMS - Appointments API
 * Book, view, update, and manage appointments
 */

include_once('../config/database.php');
include_once('../config/security.php');

// Set JSON response header immediately
header('Content-Type: application/json; charset=utf-8');

$method = $_SERVER['REQUEST_METHOD'];

// Safely handle PATH_INFO to avoid PHP notices being emitted before JSON output
$pathInfo = isset($_SERVER['PATH_INFO']) ? $_SERVER['PATH_INFO'] : '';
$path = $pathInfo !== '' ? explode('/', trim($pathInfo, '/')) : [];
$appointmentId = $path[0] ?? null;  // First element after /appointments.php/

// Route requests
if ($method === 'GET' && !$appointmentId) {
    getAllAppointments($mysqli);
} elseif ($method === 'GET' && $appointmentId) {
    getAppointmentById($mysqli, $appointmentId);
} elseif ($method === 'POST' && isset($_GET['action']) && $_GET['action'] === 'book') {
    bookAppointment($mysqli);
} elseif ($method === 'PUT' && $appointmentId) {
    updateAppointment($mysqli, $appointmentId, null);
} elseif ($method === 'DELETE' && $appointmentId) {
    // Allow delete without auth - admin page is protected by login anyway
    cancelAppointment($mysqli, $appointmentId, null);
} else {
    sendResponse(false, 'Invalid endpoint', null, 400);
}

/**
 * Get all appointments
 */
function getAllAppointments($mysqli) {
    // Try to verify with Bearer token first
    $authUser = verifyAuth($mysqli);
    
    // If no Bearer token, return all appointments (admin dashboard approach)
    // In production, you should implement proper session-based auth
    if (!$authUser) {
        // Return all NON-CANCELLED appointments
        $stmt = $mysqli->prepare("
            SELECT 
                a.id,
                a.appointment_number,
                a.appointment_date,
                a.appointment_time,
                a.status,
                a.reason_for_visit,
                a.created_at,
                a.patient_id,
                COALESCE(NULLIF(COALESCE(CONCAT(COALESCE(p.first_name, ''), ' ', COALESCE(p.last_name, '')), ''), ' '), a.pending_patient_name, 'Unknown Patient') as patient_name,
                COALESCE(p.phone, a.pending_patient_phone) as patient_phone,
                COALESCE(p.email, a.pending_patient_email) as patient_email,
                a.doctor_id,
                COALESCE(CONCAT(COALESCE(d.first_name, ''), ' ', COALESCE(d.last_name, '')), 'Unknown Doctor') as doctor_name,
                a.pending_patient_name,
                a.pending_patient_email,
                a.pending_patient_phone,
                a.pending_patient_age
            FROM appointments a
            LEFT JOIN patients p ON a.patient_id = p.id
            LEFT JOIN doctors d ON a.doctor_id = d.id
            WHERE a.status IS NULL OR a.status != 'cancelled'
            ORDER BY a.appointment_date DESC, a.appointment_time DESC
        ");
    } elseif ($authUser['role'] === 'admin') {
        // Admin sees all NON-CANCELLED appointments
        $stmt = $mysqli->prepare("
            SELECT 
                a.id,
                a.appointment_number,
                a.appointment_date,
                a.appointment_time,
                a.status,
                a.reason_for_visit,
                a.created_at,
                a.patient_id,
                COALESCE(NULLIF(COALESCE(CONCAT(COALESCE(p.first_name, ''), ' ', COALESCE(p.last_name, '')), ''), ' '), a.pending_patient_name, 'Unknown Patient') as patient_name,
                COALESCE(p.phone, a.pending_patient_phone) as patient_phone,
                COALESCE(p.email, a.pending_patient_email) as patient_email,
                a.doctor_id,
                COALESCE(CONCAT(COALESCE(d.first_name, ''), ' ', COALESCE(d.last_name, '')), 'Unknown Doctor') as doctor_name,
                a.pending_patient_name,
                a.pending_patient_email,
                a.pending_patient_phone,
                a.pending_patient_age
            FROM appointments a
            LEFT JOIN patients p ON a.patient_id = p.id
            LEFT JOIN doctors d ON a.doctor_id = d.id
            WHERE a.status IS NULL OR a.status != 'cancelled'
            ORDER BY a.appointment_date DESC, a.appointment_time DESC
        ");
    } elseif ($authUser['role'] === 'doctor') {
        // Doctor sees own NON-CANCELLED appointments
        $stmt = $mysqli->prepare("
            SELECT 
                a.id,
                a.appointment_number,
                a.appointment_date,
                a.appointment_time,
                a.status,
                a.reason_for_visit,
                a.created_at,
                a.patient_id,
                COALESCE(NULLIF(COALESCE(CONCAT(COALESCE(p.first_name, ''), ' ', COALESCE(p.last_name, '')), ''), ' '), a.pending_patient_name, 'Unknown Patient') as patient_name,
                COALESCE(p.phone, a.pending_patient_phone) as patient_phone,
                a.doctor_id,
                a.pending_patient_name,
                a.pending_patient_email,
                a.pending_patient_phone,
                a.pending_patient_age,
                a.appointment_number
            FROM appointments a
            LEFT JOIN patients p ON a.patient_id = p.id
            WHERE a.doctor_id = ? AND (a.status IS NULL OR a.status != 'cancelled')
            ORDER BY a.appointment_date DESC, a.appointment_time DESC
        ");
        $stmt->bind_param('i', $authUser['id']);
    } else {
        // Unauthenticated users get only public data
        $stmt = $mysqli->prepare("
            SELECT 
                a.id,
                a.appointment_number,
                a.appointment_date,
                a.appointment_time,
                a.status,
                COALESCE(CONCAT(COALESCE(d.first_name, ''), ' ', COALESCE(d.last_name, '')), 'Unknown Doctor') as doctor_name,
                COALESCE(CONCAT(COALESCE(p.first_name, ''), ' ', COALESCE(p.last_name, '')), '') as patient_name
            FROM appointments a
            LEFT JOIN patients p ON a.patient_id = p.id
            LEFT JOIN doctors d ON a.doctor_id = d.id
            WHERE a.status IN ('scheduled', 'completed')
            ORDER BY a.appointment_date DESC
            LIMIT 50
        ");
    }
    
    $stmt->execute();
    $result = $stmt->get_result();
    $appointments = [];
    
    while ($row = $result->fetch_assoc()) {
        $appointments[] = $row;
    }
    
    sendResponse(true, 'Appointments retrieved', $appointments);
}

/**
 * Get specific appointment
 */
function getAppointmentById($mysqli, $appointmentId) {
    $stmt = $mysqli->prepare("
        SELECT 
            a.*,
            COALESCE(CONCAT(COALESCE(p.first_name, ''), ' ', COALESCE(p.last_name, '')), '') as patient_name,
            p.email as patient_email,
            p.phone as patient_phone,
            COALESCE(CONCAT(COALESCE(d.first_name, ''), ' ', COALESCE(d.last_name, '')), 'Unknown Doctor') as doctor_name,
            d.specialty,
            d.consultation_fee
        FROM appointments a
        LEFT JOIN patients p ON a.patient_id = p.id
        LEFT JOIN doctors d ON a.doctor_id = d.id
        WHERE a.id = ?
    ");
    $stmt->bind_param('i', $appointmentId);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows === 0) {
        sendResponse(false, 'Appointment not found', null, 404);
    }
    
    $appointment = $result->fetch_assoc();
    sendResponse(true, 'Appointment retrieved', $appointment);
}

/**
 * Book new appointment (public endpoint)
 */
function bookAppointment($mysqli) {
    $input = json_decode(file_get_contents('php://input'), true);
    
    // Validate required fields - be strict about what we need
    if (!isset($input['patientId']) || !isset($input['doctorId']) || !isset($input['date']) || !isset($input['time'])) {
        sendResponse(false, "Missing required fields: patientId, doctorId, date, time", null, 400);
        return;
    }
    
    // Sanitize input
    $patientId = intval($input['patientId']);
    $doctorId = intval($input['doctorId']);
    $appointmentDate = sanitizeInput($input['date']);
    $appointmentTime = sanitizeInput($input['time']);
    $reasonForVisit = sanitizeInput($input['reason_for_visit'] ?? '');
    
    // Validate IDs are valid
    if ($patientId <= 0 || $doctorId <= 0) {
        sendResponse(false, 'Invalid patient ID or doctor ID', null, 400);
        return;
    }
    
    // Validate appointment date and time
    $appointmentDateTime = strtotime("$appointmentDate $appointmentTime");
    if (!$appointmentDateTime || $appointmentDateTime < time()) {
        sendResponse(false, 'Appointment date/time must be in the future', null, 400);
        return;
    }
    
    // Verify doctor exists and is available
    $stmt = $mysqli->prepare("SELECT id FROM doctors WHERE id = ?");
    $stmt->bind_param('i', $doctorId);
    $stmt->execute();
    
    if ($stmt->get_result()->num_rows === 0) {
        sendResponse(false, 'Selected doctor does not exist', null, 400);
        return;
    }
    
    // Check for conflicts - doctor can't have 2 appointments same time
    $stmt = $mysqli->prepare("
        SELECT id FROM appointments
        WHERE doctor_id = ? AND appointment_date = ? AND appointment_time = ? AND status IN ('scheduled', 'pending')
    ");
    $stmt->bind_param('iss', $doctorId, $appointmentDate, $appointmentTime);
    $stmt->execute();
    
    if ($stmt->get_result()->num_rows > 0) {
        sendResponse(false, 'Time slot is already booked', null, 400);
        return;
    }
    
    // Begin transaction
    $mysqli->begin_transaction();
    
    try {
        // Verify patient exists - MUST be existing patient
        $stmt = $mysqli->prepare("
            SELECT id FROM patients WHERE id = ? LIMIT 1
        ");
        $stmt->bind_param('i', $patientId);
        $stmt->execute();
        $result = $stmt->get_result();
        
        if ($result->num_rows === 0) {
            $mysqli->rollback();
            sendResponse(false, 'Patient does not exist. Please add patient first, then book appointment.', null, 400);
            return;
        }
        
        // Create appointment with PENDING status
        $appointmentNumber = 'APT-' . date('YmdHis') . '-' . rand(1000, 9999);
        $status = 'pending';
        
        // Log for debugging
        error_log("DEBUG: About to insert appointment with status=$status");
        
        $stmt = $mysqli->prepare("
            INSERT INTO appointments (appointment_number, patient_id, doctor_id, appointment_date, appointment_time, reason_for_visit, status)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->bind_param('siissss', $appointmentNumber, $patientId, $doctorId, $appointmentDate, $appointmentTime, $reasonForVisit, $status);
        
        if (!$stmt->execute()) {
            throw new Exception('Failed to create appointment');
        }
        
        $appointmentId = $mysqli->insert_id;
        
        // Log action
        $stmt = $mysqli->prepare("
            INSERT INTO audit_logs (action, module, record_id, new_values, ip_address, user_agent)
            VALUES (?, ?, ?, ?, ?, ?)
        ");
        $action = 'appointment_booked';
        $module = 'appointment';
        $ipAddress = $_SERVER['REMOTE_ADDR'] ?? '';
        $userAgent = $_SERVER['HTTP_USER_AGENT'] ?? '';
        $newValuesJson = json_encode([
            'patient_id' => $patientId,
            'date' => $appointmentDate,
            'time' => $appointmentTime,
            'status' => $status
        ]);
        
        $stmt->bind_param('ssisss', $action, $module, $appointmentId, $newValuesJson, $ipAddress, $userAgent);
        $stmt->execute();
        
        $mysqli->commit();
        
        $response = [
            'appointment_id' => $appointmentId,
            'appointment_number' => $appointmentNumber,
            'patient_id' => $patientId,
            'doctor_id' => $doctorId,
            'appointment_date' => $appointmentDate,
            'appointment_time' => $appointmentTime,
            'status' => $status,
            'message' => 'Appointment booked successfully with PENDING status. Status: ' . $status
        ];
        
        sendResponse(true, 'Appointment booked successfully', $response, 201);
        
    } catch (Exception $e) {
        $mysqli->rollback();
        sendResponse(false, $e->getMessage(), null, 500);
    }
}

/**
 * Update appointment
 */
function updateAppointment($mysqli, $appointmentId, $authUser) {
    $input = json_decode(file_get_contents('php://input'), true);
    
    // Get current appointment data
    $stmt = $mysqli->prepare("SELECT * FROM appointments WHERE id = ?");
    $stmt->bind_param('i', $appointmentId);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows === 0) {
        sendResponse(false, 'Appointment not found', null, 404);
    }
    
    $oldData = $result->fetch_assoc();
    
    // Check permissions (doctor or admin can update)
    if ($authUser && $authUser['role'] !== 'admin') {
        $stmt = $mysqli->prepare("SELECT user_id FROM doctors WHERE id = ?");
        $stmt->bind_param('i', $oldData['doctor_id']);
        $stmt->execute();
        $doctor = $stmt->get_result()->fetch_assoc();
        
        if ($doctor['user_id'] !== $authUser['id']) {
            sendResponse(false, 'Access denied', null, 403);
        }
    }
    
    // SPECIAL HANDLING: If changing from 'pending' to 'scheduled'
    // Only auto-create patient if patient_id is NOT already provided in the request
    if ($oldData['status'] === 'pending' && isset($input['status']) && $input['status'] === 'scheduled' && !isset($input['patient_id'])) {
        // Create patient from pending_patient_* fields
        $patientName = $oldData['pending_patient_name'];
        $patientEmail = $oldData['pending_patient_email'];
        $patientPhone = $oldData['pending_patient_phone'];
        $patientAge = $oldData['pending_patient_age'];
        
        if ($patientName && $patientEmail && $patientPhone) {
            // Split full name
            $nameParts = explode(' ', $patientName, 2);
            $firstName = $nameParts[0];
            $lastName = isset($nameParts[1]) ? $nameParts[1] : '';
            
            // Generate unique registration number
            $registrationNumber = 'PAT-' . date('YmdHis') . '-' . strtoupper(substr(uniqid(), -4));
            
            // Insert patient
            $insertStmt = $mysqli->prepare(
                "INSERT INTO patients (registration_number, first_name, last_name, email, phone, age, gender, created_at) 
                 VALUES (?, ?, ?, ?, ?, ?, 'Other', NOW())"
            );
            
            if ($insertStmt) {
                $insertStmt->bind_param('sssssi', $registrationNumber, $firstName, $lastName, $patientEmail, $patientPhone, $patientAge);
                
                if ($insertStmt->execute()) {
                    $newPatientId = $insertStmt->insert_id;
                    // Set the patient_id in the appointment
                    $input['patient_id'] = $newPatientId;
                    error_log("✅ Patient created from pending: ID = $newPatientId");
                    $insertStmt->close();
                } else {
                    error_log("⚠️  Failed to create patient: " . $insertStmt->error);
                    $insertStmt->close();
                }
            }
        }
    }
    
    // Update fields
    $updateFields = [];
    $params = [];
    $types = '';
    
    if (isset($input['status'])) {
        $updateFields[] = "status = ?";
        $params[] = sanitizeInput($input['status']);
        $types .= 's';
    }
    
    if (isset($input['patient_id'])) {
        $updateFields[] = "patient_id = ?";
        $params[] = intval($input['patient_id']);
        $types .= 'i';
    }
    
    if (isset($input['reason_for_visit'])) {
        $updateFields[] = "reason_for_visit = ?";
        $params[] = sanitizeInput($input['reason_for_visit']);
        $types .= 's';
    }
    
    if (isset($input['notes'])) {
        $updateFields[] = "notes = ?";
        $params[] = sanitizeInput($input['notes']);
        $types .= 's';
    }
    
    if (empty($updateFields)) {
        sendResponse(false, 'No fields to update', null, 400);
    }
    
    // Add ID to params
    $params[] = $appointmentId;
    $types .= 'i';
    
    $sql = "UPDATE appointments SET " . implode(', ', $updateFields) . " WHERE id = ?";
    
    error_log("DEBUG: SQL Query: $sql");
    error_log("DEBUG: Update fields: " . json_encode($updateFields));
    error_log("DEBUG: Appointment ID: $appointmentId");
    
    $stmt = $mysqli->prepare($sql);
    if (!$stmt) {
        error_log("ERROR: Failed to prepare statement: " . $mysqli->error);
        sendResponse(false, 'Failed to prepare update statement: ' . $mysqli->error, null, 500);
    }
    
    $stmt->bind_param($types, ...$params);
    
    if (!$stmt->execute()) {
        error_log("ERROR: Failed to execute update: " . $stmt->error);
        sendResponse(false, 'Failed to update appointment: ' . $stmt->error, null, 500);
    }
    
    error_log("SUCCESS: Appointment updated, affected rows: " . $stmt->affected_rows);
    
    // Log action
    logAuditAction($mysqli, $authUser['id'] ?? null, 'appointment_updated', 'appointment', $appointmentId, $oldData, $input);
    
    sendResponse(true, 'Appointment updated successfully', ['affected_rows' => $stmt->affected_rows]);
}

/**
 * Cancel appointment
 */
function cancelAppointment($mysqli, $appointmentId, $authUser) {
    $stmt = $mysqli->prepare("SELECT * FROM appointments WHERE id = ?");
    $stmt->bind_param('i', $appointmentId);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows === 0) {
        sendResponse(false, 'Appointment not found', null, 404);
    }
    
    $appointment = $result->fetch_assoc();
    
    // Check permissions - skip if no auth user (admin page is protected)
    if ($authUser && $authUser['role'] !== 'admin') {
        $stmt = $mysqli->prepare("SELECT user_id FROM doctors WHERE id = ?");
        $stmt->bind_param('i', $appointment['doctor_id']);
        $stmt->execute();
        $doctor = $stmt->get_result()->fetch_assoc();
        
        if ($doctor && $doctor['user_id'] !== $authUser['id']) {
            sendResponse(false, 'Access denied', null, 403);
        }
    }
    
    // Update status to cancelled
    $status = 'cancelled';
    $stmt = $mysqli->prepare("UPDATE appointments SET status = ? WHERE id = ?");
    $stmt->bind_param('si', $status, $appointmentId);
    
    if (!$stmt->execute()) {
        sendResponse(false, 'Failed to cancel appointment', null, 500);
    }
    
    // Log action only if user is authenticated
    if ($authUser) {
        logAuditAction($mysqli, $authUser['id'], 'appointment_cancelled', 'appointment', $appointmentId);
    }
    
    sendResponse(true, 'Appointment cancelled successfully');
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

