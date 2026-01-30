<?php
/**
 * ASTMIKA Patient Management API
 * Handles patient CRUD operations
 */

// Prevent any output before JSON response
ob_start();
error_reporting(0);
ini_set('display_errors', 0);

require_once '../config.php';

// Clear any previous output from requires
ob_clean();

// Set JSON response headers IMMEDIATELY
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

// Handle OPTIONS preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

class Patient {

    private $db;
    
    public function __construct($dbConnection) {
        $this->db = $dbConnection;
    }
    
    /**
     * Create new patient
     */
    public function create($data) {
        try {
            $sql = "INSERT INTO patients (
                registration_number, first_name, last_name, email, phone,
                date_of_birth, age, gender, blood_group, address, city, state,
                postal_code, emergency_contact_name, emergency_contact_phone,
                allergies, medical_history, status
            ) VALUES (
                :reg_number, :first_name, :last_name, :email, :phone,
                :dob, :age, :gender, :blood_group, :address, :city, :state,
                :postal_code, :emergency_name, :emergency_phone,
                :allergies, :medical_history, :status
            )";

            $stmt = $this->db->prepare($sql);

            // Generate registration number
            $regNumber = 'PAT-' . date('YmdHis');
            
            // Prepare all variables first (bindParam requires variables, not expressions)
            $first_name = $data['first_name'] ?? '';
            $last_name = $data['last_name'] ?? '';
            $email = $data['email'] ?? '';
            $phone = $data['phone'] ?? '';
            $dob = $data['date_of_birth'] ?? NULL;
            $age = $data['age'] ?? NULL;
            $gender = $data['gender'] ?? '';
            $blood_group = $data['blood_group'] ?? NULL;
            $address = $data['address'] ?? '';
            $city = $data['city'] ?? NULL;
            $state = $data['state'] ?? NULL;
            $postal_code = $data['postal_code'] ?? NULL;
            $emergency_name = $data['emergency_contact_name'] ?? NULL;
            $emergency_phone = $data['emergency_contact_phone'] ?? NULL;
            $allergies = $data['allergies'] ?? NULL;
            $medical_history = $data['medical_history'] ?? NULL;
            $status = 'active';

            // Now bind the variables
            $stmt->bindParam(':reg_number', $regNumber);
            $stmt->bindParam(':first_name', $first_name);
            $stmt->bindParam(':last_name', $last_name);
            $stmt->bindParam(':email', $email);
            $stmt->bindParam(':phone', $phone);
            $stmt->bindValue(':dob', $dob);
            $stmt->bindValue(':age', $age);
            $stmt->bindParam(':gender', $gender);
            $stmt->bindValue(':blood_group', $blood_group);
            $stmt->bindParam(':address', $address);
            $stmt->bindValue(':city', $city);
            $stmt->bindValue(':state', $state);
            $stmt->bindValue(':postal_code', $postal_code);
            $stmt->bindValue(':emergency_name', $emergency_name);
            $stmt->bindValue(':emergency_phone', $emergency_phone);
            $stmt->bindValue(':allergies', $allergies);
            $stmt->bindValue(':medical_history', $medical_history);
            $stmt->bindParam(':status', $status);

            if ($stmt->execute()) {
                return array(
                    'success' => true,
                    'message' => 'Patient created successfully',
                    'patient_id' => $this->db->lastInsertId(),
                    'registration_number' => $regNumber
                );
            }
        } catch (Exception $e) {
            logMessage("Patient create error: " . $e->getMessage(), 'error');
            return array(
                'success' => false,
                'message' => 'Error creating patient: ' . $e->getMessage()
            );
        }
    }
    
    /**
     * Get all patients
     */
    public function getAll($page = 1, $limit = 25, $search = '') {
        try {
            $offset = ($page - 1) * $limit;
            
            $sql = "SELECT * FROM patients WHERE 1=1";
            
            if (!empty($search)) {
                $sql .= " AND (first_name LIKE :search OR last_name LIKE :search OR email LIKE :search OR phone LIKE :search OR registration_number LIKE :search)";
            }
            
            $sql .= " ORDER BY registration_date DESC LIMIT :offset, :limit";
            
            $stmt = $this->db->prepare($sql);
            
            if (!empty($search)) {
                $searchTerm = '%' . $search . '%';
                $stmt->bindParam(':search', $searchTerm);
            }
            
            $stmt->bindParam(':offset', $offset, PDO::PARAM_INT);
            $stmt->bindParam(':limit', $limit, PDO::PARAM_INT);
            $stmt->execute();
            
            return array(
                'success' => true,
                'data' => $stmt->fetchAll(),
                'page' => $page,
                'limit' => $limit
            );
        } catch (Exception $e) {
            logMessage("Patient getAll error: " . $e->getMessage(), 'error');
            return array(
                'success' => false,
                'message' => 'Error fetching patients: ' . $e->getMessage()
            );
        }
    }
    
    /**
     * Get single patient
     */
    public function getById($patientId) {
        try {
            $sql = "SELECT * FROM patients WHERE id = :id";
            $stmt = $this->db->prepare($sql);
            $stmt->bindParam(':id', $patientId);
            $stmt->execute();
            
            $patient = $stmt->fetch();
            
            if ($patient) {
                // Get patient's appointments
                $patient['appointments'] = $this->getPatientAppointments($patientId);
                // Get patient's bills
                $patient['bills'] = $this->getPatientBills($patientId);
                
                return array(
                    'success' => true,
                    'data' => $patient
                );
            } else {
                return array(
                    'success' => false,
                    'message' => 'Patient not found'
                );
            }
        } catch (Exception $e) {
            logMessage("Patient getById error: " . $e->getMessage(), 'error');
            return array(
                'success' => false,
                'message' => 'Error fetching patient: ' . $e->getMessage()
            );
        }
    }
    
    /**
     * Get patient appointments
     */
    private function getPatientAppointments($patientId) {
        try {
            $sql = "SELECT a.*, d.specialization, u.full_name as doctor_name 
                    FROM appointments a
                    LEFT JOIN doctors d ON a.doctor_id = d.id
                    LEFT JOIN users u ON d.user_id = u.id
                    WHERE a.patient_id = :patient_id
                    ORDER BY a.appointment_date DESC
                    LIMIT 10";
            
            $stmt = $this->db->prepare($sql);
            $stmt->bindParam(':patient_id', $patientId);
            $stmt->execute();
            
            return $stmt->fetchAll();
        } catch (Exception $e) {
            return array();
        }
    }
    
    /**
     * Get patient bills
     */
    private function getPatientBills($patientId) {
        try {
            $sql = "SELECT * FROM bills WHERE patient_id = :patient_id ORDER BY bill_date DESC LIMIT 10";
            $stmt = $this->db->prepare($sql);
            $stmt->bindParam(':patient_id', $patientId);
            $stmt->execute();
            
            return $stmt->fetchAll();
        } catch (Exception $e) {
            return array();
        }
    }
    
    /**
     * Update patient
     */
    public function update($patientId, $data) {
        try {
            $sql = "UPDATE patients SET 
                    first_name = :first_name,
                    last_name = :last_name,
                    email = :email,
                    phone = :phone,
                    date_of_birth = :dob,
                    age = :age,
                    gender = :gender,
                    blood_group = :blood_group,
                    address = :address,
                    city = :city,
                    state = :state,
                    postal_code = :postal_code,
                    emergency_contact_name = :emergency_name,
                    emergency_contact_phone = :emergency_phone,
                    allergies = :allergies,
                    medical_history = :medical_history,
                    assigned_doctor_id = :doctor_id
                    WHERE id = :id";
            
            $stmt = $this->db->prepare($sql);
            
            // Prepare variables first (bindParam requires variables, not expressions)
            $id = $patientId;
            $first_name = $data['first_name'] ?? '';
            $last_name = $data['last_name'] ?? '';
            $email = $data['email'] ?? '';
            $phone = $data['phone'] ?? '';
            $dob = $data['date_of_birth'] ?? NULL;
            $age = $data['age'] ?? NULL;
            $gender = $data['gender'] ?? '';
            $blood_group = $data['blood_group'] ?? NULL;
            $address = $data['address'] ?? '';
            $city = $data['city'] ?? NULL;
            $state = $data['state'] ?? NULL;
            $postal_code = $data['postal_code'] ?? NULL;
            $emergency_name = $data['emergency_contact_name'] ?? NULL;
            $emergency_phone = $data['emergency_contact_phone'] ?? NULL;
            $allergies = $data['allergies'] ?? NULL;
            $medical_history = $data['medical_history'] ?? NULL;
            $doctor_id = $data['assigned_doctor_id'] ?? NULL;
            
            // Now bind the variables
            $stmt->bindParam(':id', $id);
            $stmt->bindParam(':first_name', $first_name);
            $stmt->bindParam(':last_name', $last_name);
            $stmt->bindParam(':email', $email);
            $stmt->bindParam(':phone', $phone);
            $stmt->bindParam(':dob', $dob);
            $stmt->bindParam(':age', $age);
            $stmt->bindParam(':gender', $gender);
            $stmt->bindParam(':blood_group', $blood_group);
            $stmt->bindParam(':address', $address);
            $stmt->bindParam(':city', $city);
            $stmt->bindParam(':state', $state);
            $stmt->bindParam(':postal_code', $postal_code);
            $stmt->bindParam(':emergency_name', $emergency_name);
            $stmt->bindParam(':emergency_phone', $emergency_phone);
            $stmt->bindParam(':allergies', $allergies);
            $stmt->bindParam(':medical_history', $medical_history);
            $stmt->bindParam(':doctor_id', $doctor_id);
            
            if ($stmt->execute()) {
                return array(
                    'success' => true,
                    'message' => 'Patient updated successfully'
                );
            }
        } catch (Exception $e) {
            logMessage("Patient update error: " . $e->getMessage(), 'error');
            return array(
                'success' => false,
                'message' => 'Error updating patient: ' . $e->getMessage()
            );
        }
    }
    
    /**
     * Discharge patient
     */
    public function discharge($patientId, $notes = '') {
        try {
            $sql = "UPDATE patients SET status = 'discharged', last_visit = NOW() WHERE id = :id";
            $stmt = $this->db->prepare($sql);
            $stmt->bindParam(':id', $patientId);
            
            if ($stmt->execute()) {
                // Log activity
                logMessage("Patient {$patientId} discharged. Notes: {$notes}", 'info');
                
                return array(
                    'success' => true,
                    'message' => 'Patient discharged successfully'
                );
            }
        } catch (Exception $e) {
            logMessage("Patient discharge error: " . $e->getMessage(), 'error');
            return array(
                'success' => false,
                'message' => 'Error discharging patient: ' . $e->getMessage()
            );
        }
    }
    
    /**
     * Delete patient
     */
    public function delete($patientId) {
        try {
            $sql = "DELETE FROM patients WHERE id = :id";
            $stmt = $this->db->prepare($sql);
            $stmt->bindParam(':id', $patientId);
            
            if ($stmt->execute()) {
                return array(
                    'success' => true,
                    'message' => 'Patient deleted successfully'
                );
            }
        } catch (Exception $e) {
            logMessage("Patient delete error: " . $e->getMessage(), 'error');
            return array(
                'success' => false,
                'message' => 'Error deleting patient: ' . $e->getMessage()
            );
        }
    }
    
    /**
     * Get patient statistics
     */
    public function getStatistics() {
        try {
            $stats = array();
            
            // Total patients
            $result = $this->db->query("SELECT COUNT(*) as count FROM patients WHERE status = 'active'");
            $stats['total_active'] = $result->fetch()['count'];
            
            // Discharged patients
            $result = $this->db->query("SELECT COUNT(*) as count FROM patients WHERE status = 'discharged'");
            $stats['total_discharged'] = $result->fetch()['count'];
            
            // Patients with due payments
            $result = $this->db->query("SELECT COUNT(*) as count FROM bills WHERE patient_id IS NOT NULL AND payment_status IN ('pending', 'overdue')");
            $stats['due_patients'] = $result->fetch()['count'];
            
            // New patients this month
            $result = $this->db->query("SELECT COUNT(*) as count FROM patients WHERE MONTH(registration_date) = MONTH(NOW()) AND YEAR(registration_date) = YEAR(NOW())");
            $stats['new_patients_month'] = $result->fetch()['count'];
            
            return array(
                'success' => true,
                'data' => $stats
            );
        } catch (Exception $e) {
            logMessage("Patient statistics error: " . $e->getMessage(), 'error');
            return array(
                'success' => false,
                'message' => 'Error getting statistics'
            );
        }
    }
}

// ==================== API ROUTING ====================

try {
    $db = getDBConnection();
    $patient = new Patient($db);
    
    $method = $_SERVER['REQUEST_METHOD'];
    $request = isset($_GET['action']) ? $_GET['action'] : '';
    
    // Debug logging
    error_log("API Call: Method=" . $method . ", Action=" . $request);
    
    switch ($method) {
        case 'GET':
            if ($request === 'list') {
                $page = $_GET['page'] ?? 1;
                $limit = $_GET['limit'] ?? 25;
                $search = $_GET['search'] ?? '';
                echo json_encode($patient->getAll($page, $limit, $search));
            } elseif ($request === 'view' && isset($_GET['id'])) {
                echo json_encode($patient->getById($_GET['id']));
            } elseif ($request === 'stats') {
                echo json_encode($patient->getStatistics());
            } elseif ($request === 'count') {
                // Get patient counts - active and total
                try {
                    $activeResult = $db->query("SELECT COUNT(*) as count FROM patients WHERE status = 'active'");
                    $activeRow = $activeResult->fetch(PDO::FETCH_ASSOC);
                    
                    $totalResult = $db->query("SELECT COUNT(*) as count FROM patients WHERE status IN ('active', 'discharged')");
                    $totalRow = $totalResult->fetch(PDO::FETCH_ASSOC);
                    
                    echo json_encode([
                        'success' => true,
                        'count' => (int)$activeRow['count'],  // For backward compatibility
                        'active_count' => (int)$activeRow['count'],
                        'total_count' => (int)$totalRow['count'],
                        'timestamp' => date('Y-m-d H:i:s')
                    ]);
                } catch (Exception $e) {
                    echo json_encode([
                        'success' => false,
                        'message' => 'Error getting patient count: ' . $e->getMessage()
                    ]);
                }
            }
            break;
            
        case 'POST':
            $data = json_decode(file_get_contents('php://input'), true);
            error_log("POST Request - Action: " . $request . ", Data: " . json_encode($data));
            
            if ($request === 'create') {
                error_log("Creating patient with data: " . json_encode($data));
                $result = $patient->create($data);
                error_log("Create result: " . json_encode($result));
                echo json_encode($result);
            } elseif ($request === 'discharge' && isset($data['patient_id'])) {
                echo json_encode($patient->discharge($data['patient_id'], $data['notes'] ?? ''));
            } else {
                error_log("POST action not matched - request: " . $request);
                echo json_encode(['error' => 'Unknown POST action: ' . $request]);
            }
            break;
            
        case 'PUT':
            $data = json_decode(file_get_contents('php://input'), true);
            
            if ($request === 'update' && isset($data['patient_id'])) {
                echo json_encode($patient->update($data['patient_id'], $data));
            }
            break;
            
        case 'DELETE':
            if ($request === 'delete' && isset($_GET['id'])) {
                echo json_encode($patient->delete($_GET['id']));
            }
            break;
            
        case 'OPTIONS':
            http_response_code(200);
            break;
            
        default:
            http_response_code(405);
            echo json_encode(['error' => 'Method Not Allowed']);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => $e->getMessage()]);
    logMessage("API error: " . $e->getMessage(), 'error');
}
?>
