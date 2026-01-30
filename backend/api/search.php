<?php
/**
 * ASTMIKA Search API
 * Handles unified search for patients, doctors, appointments, and bills
 */

require_once '../config.php';

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');

try {
    // Get search parameters
    $type = $_GET['type'] ?? 'all'; // all, patients, doctors, appointments, bills
    $query = $_GET['q'] ?? '';
    
    // Validate query
    if (empty($query) || strlen($query) < 1) {
        echo json_encode([
            'success' => false,
            'message' => 'Search query is required',
            'data' => []
        ]);
        exit;
    }
    
    $query = '%' . $query . '%';
    $results = [];
    
    // Search Patients
    if ($type === 'all' || $type === 'patients') {
        try {
            $sql = "SELECT id, CONCAT(first_name, ' ', last_name) as name, email, phone, age, gender, status, registration_number as patient_id 
                    FROM patients 
                    WHERE first_name LIKE :query 
                    OR last_name LIKE :query 
                    OR email LIKE :query 
                    OR phone LIKE :query 
                    OR registration_number LIKE :query
                    LIMIT 20";
            
            $stmt = $db->prepare($sql);
            $stmt->bindParam(':query', $query, PDO::PARAM_STR);
            $stmt->execute();
            $patients = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            if (!empty($patients)) {
                $results['patients'] = array_map(function($p) {
                    return [
                        'id' => $p['id'],
                        'patient_id' => $p['patient_id'],
                        'name' => $p['name'],
                        'email' => $p['email'],
                        'phone' => $p['phone'],
                        'age' => $p['age'],
                        'gender' => $p['gender'],
                        'status' => $p['status'],
                        'type' => 'patient'
                    ];
                }, $patients);
            }
        } catch (Exception $e) {
            $results['patients'] = [];
        }
    }
    
    // Search Doctors
    if ($type === 'all' || $type === 'doctors') {
        try {
            $sql = "SELECT id, first_name, last_name, email, phone, specialty, qualification, 
                    CONCAT(first_name, ' ', last_name) as name, status 
                    FROM doctors 
                    WHERE first_name LIKE :query 
                    OR last_name LIKE :query 
                    OR email LIKE :query 
                    OR phone LIKE :query 
                    OR specialty LIKE :query
                    LIMIT 20";
            
            $stmt = $db->prepare($sql);
            $stmt->bindParam(':query', $query, PDO::PARAM_STR);
            $stmt->execute();
            $doctors = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            if (!empty($doctors)) {
                $results['doctors'] = array_map(function($d) {
                    return [
                        'id' => $d['id'],
                        'name' => $d['name'],
                        'email' => $d['email'],
                        'phone' => $d['phone'],
                        'specialty' => $d['specialty'],
                        'qualification' => $d['qualification'],
                        'status' => $d['status'],
                        'type' => 'doctor'
                    ];
                }, $doctors);
            }
        } catch (Exception $e) {
            $results['doctors'] = [];
        }
    }
    
    // Search Appointments
    if ($type === 'all' || $type === 'appointments') {
        try {
            $sql = "SELECT a.id, p.first_name as patient_first_name, p.last_name as patient_last_name, 
                    d.first_name as doctor_first_name, d.last_name as doctor_last_name, 
                    a.appointment_date, a.appointment_time, a.status,
                    CONCAT(p.first_name, ' ', p.last_name) as patient_name,
                    CONCAT(d.first_name, ' ', d.last_name) as doctor_name
                    FROM appointments a
                    JOIN patients p ON a.patient_id = p.id
                    JOIN doctors d ON a.doctor_id = d.id
                    WHERE p.first_name LIKE :query 
                    OR p.last_name LIKE :query 
                    OR d.first_name LIKE :query 
                    OR d.last_name LIKE :query
                    LIMIT 20";
            
            $stmt = $db->prepare($sql);
            $stmt->bindParam(':query', $query, PDO::PARAM_STR);
            $stmt->execute();
            $appointments = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            if (!empty($appointments)) {
                $results['appointments'] = array_map(function($a) {
                    return [
                        'id' => $a['id'],
                        'patient_name' => $a['patient_name'],
                        'doctor_name' => $a['doctor_name'],
                        'appointment_date' => $a['appointment_date'],
                        'appointment_time' => $a['appointment_time'],
                        'status' => $a['status'],
                        'type' => 'appointment'
                    ];
                }, $appointments);
            }
        } catch (Exception $e) {
            $results['appointments'] = [];
        }
    }
    
    // Search Bills
    if ($type === 'all' || $type === 'bills') {
        try {
            $sql = "SELECT b.id, p.first_name as patient_first_name, p.last_name as patient_last_name,
                    b.bill_date, b.total_amount, b.status,
                    CONCAT(p.first_name, ' ', p.last_name) as patient_name
                    FROM bills b
                    JOIN patients p ON b.patient_id = p.id
                    WHERE p.first_name LIKE :query 
                    OR p.last_name LIKE :query 
                    OR b.bill_date LIKE :query
                    LIMIT 20";
            
            $stmt = $db->prepare($sql);
            $stmt->bindParam(':query', $query, PDO::PARAM_STR);
            $stmt->execute();
            $bills = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            if (!empty($bills)) {
                $results['bills'] = array_map(function($b) {
                    return [
                        'id' => $b['id'],
                        'patient_name' => $b['patient_name'],
                        'bill_date' => $b['bill_date'],
                        'total_amount' => $b['total_amount'],
                        'status' => $b['status'],
                        'type' => 'bill'
                    ];
                }, $bills);
            }
        } catch (Exception $e) {
            $results['bills'] = [];
        }
    }
    
    echo json_encode([
        'success' => true,
        'message' => 'Search completed',
        'query' => $_GET['q'] ?? '',
        'type' => $type,
        'data' => $results
    ]);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Search error: ' . $e->getMessage(),
        'data' => []
    ]);
}
?>
