<?php
// Prevent any output before JSON
ob_start();
error_reporting(0);
ini_set('display_errors', 0);

require_once '../config.php';

// Clear any previous output
ob_clean();

// Set headers
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Handle OPTIONS preflight request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

try {
    $pdo = $db;
    
    // Ensure PDO is set to not output errors
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    $action = $_GET['action'] ?? '';
    $method = $_SERVER['REQUEST_METHOD'];
    
    // ====== GET ACTIVE DOCTORS COUNT (for dashboard) ======
    if ($action === 'count') {
        $stmt = $pdo->query('SELECT COUNT(*) as count FROM doctors WHERE status = "active"');
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        
        ob_clean();
        echo json_encode([
            'success' => true, 
            'count' => (int)$row['count'], 
            'timestamp' => date('Y-m-d H:i:s')
        ]);
        exit;
    } 
    
    // ====== LIST ALL DOCTORS ======
    elseif ($action === 'list') {
        $stmt = $pdo->query('SELECT id, CONCAT(first_name, " ", last_name) as name, first_name, last_name, email, phone, specialty, qualification, experience_years, image_url, status FROM doctors WHERE status = "active" ORDER BY first_name, last_name');
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        ob_clean();
        echo json_encode([
            'success' => true, 
            'data' => $rows
        ]);
        exit;
    }
    
    // ====== GET SINGLE DOCTOR ======
    elseif ($action === 'get') {
        $doctor_id = $_GET['id'] ?? null;
        
        if (!$doctor_id) {
            ob_clean();
            echo json_encode(['success' => false, 'message' => 'Doctor ID required']);
            exit;
        }
        
        $stmt = $pdo->prepare('SELECT id, CONCAT(first_name, " ", last_name) as name, first_name, last_name, email, phone, specialty, qualification, experience_years, image_url, status FROM doctors WHERE id = ?');
        $stmt->execute([$doctor_id]);
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        
        ob_clean();
        if ($row) {
            echo json_encode(['success' => true, 'data' => $row]);
        } else {
            echo json_encode(['success' => false, 'message' => 'Doctor not found']);
        }
        exit;
    }
    
    // ====== CREATE DOCTOR ======
    elseif ($action === 'create' && $method === 'POST') {
        $input = file_get_contents('php://input');
        $data = json_decode($input, true);
        
        if (json_last_error() !== JSON_ERROR_NONE) {
            ob_clean();
            echo json_encode(['success' => false, 'message' => 'Invalid JSON data']);
            exit;
        }
        
        if (empty($data['first_name']) || empty($data['specialty'])) {
            ob_clean();
            echo json_encode(['success' => false, 'message' => 'Missing required fields: first_name and specialty']);
            exit;
        }
        
        try {
            $sql = 'INSERT INTO doctors (first_name, last_name, email, phone, specialty, qualification, experience_years, image_url, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())';
            
            $stmt = $pdo->prepare($sql);
            $result = $stmt->execute([
                $data['first_name'],
                $data['last_name'] ?? '',
                $data['email'] ?? '',
                $data['phone'] ?? '',
                $data['specialty'],
                $data['qualification'] ?? '',
                intval($data['experience_years'] ?? 0),
                $data['image_url'] ?? null,
                'active'
            ]);
            
            $doctor_id = $pdo->lastInsertId();
            
            ob_clean();
            echo json_encode([
                'success' => true, 
                'message' => 'Doctor created successfully', 
                'id' => (int)$doctor_id, 
                'timestamp' => date('Y-m-d H:i:s')
            ]);
        } catch (PDOException $e) {
            ob_clean();
            echo json_encode([
                'success' => false, 
                'message' => 'Database error: ' . $e->getMessage()
            ]);
        }
        exit;
    }
    
    // ====== UPDATE DOCTOR ======
    elseif ($action === 'update' && $method === 'PUT') {
        $input = file_get_contents('php://input');
        $data = json_decode($input, true);
        
        if (json_last_error() !== JSON_ERROR_NONE) {
            ob_clean();
            echo json_encode(['success' => false, 'message' => 'Invalid JSON data']);
            exit;
        }
        
        if (!isset($data['id'])) {
            ob_clean();
            echo json_encode(['success' => false, 'message' => 'Doctor ID required']);
            exit;
        }
        
        try {
            $doctor_id = intval($data['id']);
            
            // Check if doctor exists
            $check_stmt = $pdo->prepare('SELECT id FROM doctors WHERE id = ?');
            $check_stmt->execute([$doctor_id]);
            if (!$check_stmt->fetch()) {
                ob_clean();
                echo json_encode(['success' => false, 'message' => 'Doctor not found']);
                exit;
            }
            
            // Build dynamic update query
            $updateFields = [];
            $params = [];
            
            if (isset($data['first_name'])) { 
                $updateFields[] = 'first_name = ?'; 
                $params[] = $data['first_name']; 
            }
            if (isset($data['last_name'])) { 
                $updateFields[] = 'last_name = ?'; 
                $params[] = $data['last_name']; 
            }
            if (isset($data['email'])) { 
                $updateFields[] = 'email = ?'; 
                $params[] = $data['email']; 
            }
            if (isset($data['phone'])) { 
                $updateFields[] = 'phone = ?'; 
                $params[] = $data['phone']; 
            }
            if (isset($data['specialty'])) { 
                $updateFields[] = 'specialty = ?'; 
                $params[] = $data['specialty']; 
            }
            if (isset($data['qualification'])) { 
                $updateFields[] = 'qualification = ?'; 
                $params[] = $data['qualification']; 
            }
            if (isset($data['experience_years'])) { 
                $updateFields[] = 'experience_years = ?'; 
                $params[] = intval($data['experience_years']); 
            }
            if (isset($data['image_url'])) { 
                $updateFields[] = 'image_url = ?'; 
                $params[] = $data['image_url']; 
            }
            if (isset($data['status'])) { 
                $updateFields[] = 'status = ?'; 
                $params[] = $data['status']; 
            }
            
            if (empty($updateFields)) {
                ob_clean();
                echo json_encode(['success' => false, 'message' => 'No fields to update']);
                exit;
            }
            
            $updateFields[] = 'updated_at = NOW()';
            $params[] = $doctor_id;
            
            $sql = 'UPDATE doctors SET ' . implode(', ', $updateFields) . ' WHERE id = ?';
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            
            ob_clean();
            echo json_encode([
                'success' => true, 
                'message' => 'Doctor updated successfully', 
                'id' => $doctor_id, 
                'timestamp' => date('Y-m-d H:i:s')
            ]);
        } catch (PDOException $e) {
            ob_clean();
            echo json_encode([
                'success' => false, 
                'message' => 'Database error: ' . $e->getMessage()
            ]);
        }
        exit;
    }
    
    // ====== COUNT ACTIVE DOCTORS ======
    elseif ($action === 'active-count') {
        $stmt = $pdo->query('SELECT COUNT(*) as active_count FROM doctors WHERE status = "active"');
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        
        ob_clean();
        echo json_encode([
            'success' => true, 
            'active_count' => (int)$row['active_count'], 
            'timestamp' => date('Y-m-d H:i:s')
        ]);
        exit;
    }
    
    // ====== GET DOCTORS BY SPECIALTY ======
    elseif ($action === 'by-specialty') {
        $stmt = $pdo->query('SELECT specialty, COUNT(*) as count FROM doctors WHERE status = "active" GROUP BY specialty');
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        ob_clean();
        echo json_encode([
            'success' => true, 
            'data' => $rows
        ]);
        exit;
    }
    
    // ====== DELETE DOCTOR (SOFT DELETE) ======
    elseif ($action === 'delete' && $method === 'DELETE') {
        $input = file_get_contents('php://input');
        $data = json_decode($input, true);
        
        if (json_last_error() !== JSON_ERROR_NONE) {
            ob_clean();
            echo json_encode(['success' => false, 'message' => 'Invalid JSON data']);
            exit;
        }
        
        if (!isset($data['id'])) {
            ob_clean();
            echo json_encode(['success' => false, 'message' => 'Doctor ID required']);
            exit;
        }
        
        try {
            $doctor_id = intval($data['id']);
            
            // Check if doctor exists
            $check_stmt = $pdo->prepare('SELECT id, CONCAT(first_name, " ", last_name) as name FROM doctors WHERE id = ?');
            $check_stmt->execute([$doctor_id]);
            $doctor = $check_stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$doctor) {
                ob_clean();
                echo json_encode(['success' => false, 'message' => 'Doctor not found']);
                exit;
            }
            
            // Soft delete - set status to inactive
            $sql = 'UPDATE doctors SET status = ?, updated_at = NOW() WHERE id = ?';
            $stmt = $pdo->prepare($sql);
            $stmt->execute(['inactive', $doctor_id]);
            
            ob_clean();
            echo json_encode([
                'success' => true, 
                'message' => 'Doctor deleted successfully',
                'doctor_id' => $doctor_id,
                'doctor_name' => $doctor['name'],
                'timestamp' => date('Y-m-d H:i:s')
            ]);
        } catch (PDOException $e) {
            ob_clean();
            echo json_encode([
                'success' => false, 
                'message' => 'Database error: ' . $e->getMessage()
            ]);
        }
        exit;
    }
    
    // ====== UPDATE DOCTOR AVAILABILITY STATUS ======
    elseif ($action === 'update-availability' && $method === 'PUT') {
        $input = file_get_contents('php://input');
        $data = json_decode($input, true);
        
        if (json_last_error() !== JSON_ERROR_NONE) {
            ob_clean();
            echo json_encode(['success' => false, 'message' => 'Invalid JSON data']);
            exit;
        }
        
        if (!isset($data['id']) || !isset($data['status'])) {
            ob_clean();
            echo json_encode(['success' => false, 'message' => 'Doctor ID and status are required']);
            exit;
        }
        
        $doctor_id = intval($data['id']);
        $new_status = $data['status'];
        
        // Validate status
        if (!in_array($new_status, ['active', 'inactive'])) {
            ob_clean();
            echo json_encode(['success' => false, 'message' => 'Invalid status. Use "active" or "inactive"']);
            exit;
        }
        
        try {
            // Update doctor status
            $sql = 'UPDATE doctors SET status = ?, updated_at = NOW() WHERE id = ?';
            $stmt = $pdo->prepare($sql);
            $stmt->execute([$new_status, $doctor_id]);
            
            // Get updated active doctors count
            $count_stmt = $pdo->query('SELECT COUNT(*) as active_count FROM doctors WHERE status = "active"');
            $count_row = $count_stmt->fetch(PDO::FETCH_ASSOC);
            $new_active_count = (int)$count_row['active_count'];
            
            // Get doctor name
            $name_stmt = $pdo->prepare('SELECT CONCAT(first_name, " ", last_name) as doctor_name FROM doctors WHERE id = ?');
            $name_stmt->execute([$doctor_id]);
            $name_row = $name_stmt->fetch(PDO::FETCH_ASSOC);
            
            ob_clean();
            echo json_encode([
                'success' => true, 
                'message' => 'Doctor availability updated',
                'doctor_id' => $doctor_id,
                'doctor_name' => $name_row['doctor_name'] ?? 'Unknown',
                'new_status' => $new_status,
                'new_active_count' => $new_active_count,
                'timestamp' => date('Y-m-d H:i:s')
            ]);
        } catch (PDOException $e) {
            ob_clean();
            echo json_encode([
                'success' => false, 
                'message' => 'Database error: ' . $e->getMessage()
            ]);
        }
        exit;
    }
    
    // Invalid action
    ob_clean();
    echo json_encode([
        'success' => false, 
        'message' => 'Invalid action or method',
        'received_action' => $action,
        'received_method' => $method
    ]);
    
} catch (Exception $e) {
    ob_clean();
    echo json_encode([
        'success' => false, 
        'message' => 'Server error: ' . $e->getMessage()
    ]);
} finally {
    ob_end_flush();
}
?>