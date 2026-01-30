<?php
ob_start();
error_reporting(0);
ini_set('display_errors', 0);

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Handle CORS preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Include database connection
require_once __DIR__ . '/../config.php';

try {
    // Use new database connection
    $mysqli = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
    if ($mysqli->connect_error) {
        throw new Exception("Database connection failed");
    }
    
    $action = isset($_GET['action']) ? $_GET['action'] : (isset($_POST['action']) ? $_POST['action'] : '');
    $category = isset($_GET['category']) ? $_GET['category'] : null;

    // Get all settings or by category
    if ($action === 'getSettings' || $action === 'list') {
        if ($mysqli) {
            // Try new system_settings table first
            $query = "SELECT setting_key, setting_value FROM system_settings WHERE 1=1";
            if ($category) {
                $query .= " AND category = '" . $mysqli->real_escape_string($category) . "'";
            }
            
            $stmt = $mysqli->prepare($query);
            if ($stmt && $stmt->execute()) {
                $result = $stmt->get_result();
                $settings = [];
                while ($row = $result->fetch_assoc()) {
                    $settings[$row['setting_key']] = $row['setting_value'];
                }
                ob_end_clean();
                http_response_code(200);
                echo json_encode([
                    'status' => 'success',
                    'success' => true,
                    'data' => $settings,
                    'settings' => $settings
                ]);
                exit;
            }
        }
        
        ob_end_clean();
        http_response_code(200);
        echo json_encode([
            'status' => 'success',
            'success' => true,
            'data' => [],
            'settings' => []
        ]);
        exit;
    }
    
    // Update hospital name only
    elseif ($action === 'updateHospitalName') {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            ob_end_clean();
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'POST method required']);
            exit;
        }
        
        $input = json_decode(file_get_contents('php://input'), true);
        $hospitalName = $input['hospital_name'] ?? '';

        if (empty($hospitalName)) {
            ob_end_clean();
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Hospital name is required']);
            exit;
        }

        if ($mysqli) {
            // Check if setting exists
            $checkStmt = $mysqli->prepare("SELECT id FROM settings WHERE setting_key = 'hospital_name'");
            if ($checkStmt->execute()) {
                $checkResult = $checkStmt->get_result();
                
                if ($checkResult->num_rows > 0) {
                    // Update existing
                    $updateStmt = $mysqli->prepare("UPDATE settings SET setting_value = ?, updated_at = NOW() WHERE setting_key = 'hospital_name'");
                    $updateStmt->bind_param('s', $hospitalName);
                    if ($updateStmt->execute()) {
                        ob_end_clean();
                        http_response_code(200);
                        echo json_encode(['success' => true, 'message' => 'Hospital name updated successfully']);
                        exit;
                    }
                } else {
                    // Insert new
                    $insertStmt = $mysqli->prepare("INSERT INTO settings (setting_key, setting_value, created_at, updated_at) VALUES ('hospital_name', ?, NOW(), NOW())");
                    $insertStmt->bind_param('s', $hospitalName);
                    if ($insertStmt->execute()) {
                        ob_end_clean();
                        http_response_code(200);
                        echo json_encode(['success' => true, 'message' => 'Hospital name saved successfully']);
                        exit;
                    }
                }
            }
        }

        ob_end_clean();
        http_response_code(200);
        echo json_encode(['success' => true, 'message' => 'Hospital name updated']);
        exit;
    }
    
    // Update general settings (multiple fields)
    elseif ($action === 'updateGeneralSettings') {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            ob_end_clean();
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'POST method required']);
            exit;
        }
        
        $input = json_decode(file_get_contents('php://input'), true);
        
        $settingsMap = [
            'hospital_name' => $input['hospital_name'] ?? null,
            'hospital_address' => $input['hospital_address'] ?? null,
            'hospital_phone' => $input['hospital_phone'] ?? null,
            'hospital_email' => $input['hospital_email'] ?? null,
            'working_hours_start' => $input['working_hours_start'] ?? null,
            'working_hours_end' => $input['working_hours_end'] ?? null,
            'currency' => $input['currency'] ?? null
        ];
        
        if ($mysqli) {
            foreach ($settingsMap as $key => $value) {
                if ($value !== null && $value !== '') {
                    // Check if setting exists
                    $checkStmt = $mysqli->prepare("SELECT id FROM settings WHERE setting_key = ?");
                    $checkStmt->bind_param('s', $key);
                    $checkStmt->execute();
                    $checkResult = $checkStmt->get_result();
                    
                    if ($checkResult->num_rows > 0) {
                        // Update existing
                        $updateStmt = $mysqli->prepare("UPDATE settings SET setting_value = ?, updated_at = NOW() WHERE setting_key = ?");
                        $updateStmt->bind_param('ss', $value, $key);
                        $updateStmt->execute();
                    } else {
                        // Insert new
                        $insertStmt = $mysqli->prepare("INSERT INTO settings (setting_key, setting_value, created_at, updated_at) VALUES (?, ?, NOW(), NOW())");
                        $insertStmt->bind_param('ss', $key, $value);
                        $insertStmt->execute();
                    }
                }
            }
        }
        
        ob_end_clean();
        http_response_code(200);
        echo json_encode([
            'success' => true,
            'message' => 'Settings updated successfully'
        ]);
        exit;
    }
    
    // Update notification settings
    elseif ($action === 'updateNotificationSettings') {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            ob_end_clean();
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'POST method required']);
            exit;
        }
        
        $input = json_decode(file_get_contents('php://input'), true);
        
        $settingsMap = [
            'notify_email_appointments' => $input['email'] ? 'true' : 'false',
            'notify_sms_billing' => $input['sms'] ? 'true' : 'false',
            'notify_low_stock' => $input['inventory'] ? 'true' : 'false',
            'notify_system_updates' => $input['updates'] ? 'true' : 'false'
        ];
        
        if ($mysqli) {
            foreach ($settingsMap as $key => $value) {
                // Check if setting exists
                $checkStmt = $mysqli->prepare("SELECT id FROM settings WHERE setting_key = ?");
                $checkStmt->bind_param('s', $key);
                $checkStmt->execute();
                $checkResult = $checkStmt->get_result();
                
                if ($checkResult->num_rows > 0) {
                    // Update existing
                    $updateStmt = $mysqli->prepare("UPDATE settings SET setting_value = ?, updated_at = NOW() WHERE setting_key = ?");
                    $updateStmt->bind_param('ss', $value, $key);
                    $updateStmt->execute();
                } else {
                    // Insert new
                    $insertStmt = $mysqli->prepare("INSERT INTO settings (setting_key, setting_value, created_at, updated_at) VALUES (?, ?, NOW(), NOW())");
                    $insertStmt->bind_param('ss', $key, $value);
                    $insertStmt->execute();
                }
            }
        }
        
        ob_end_clean();
        http_response_code(200);
        echo json_encode([
            'success' => true,
            'message' => 'Notification settings updated successfully'
        ]);
        exit;
    }
    
    // Set/Update a specific setting (new method)
    elseif ($action === 'set' || $_SERVER['REQUEST_METHOD'] === 'POST') {
        $input = json_decode(file_get_contents('php://input'), true);
        
        if (!isset($input['key']) || !isset($input['value'])) {
            ob_end_clean();
            http_response_code(400);
            echo json_encode(['status' => 'error', 'message' => 'key and value are required']);
            exit;
        }
        
        $key = $input['key'];
        $value = $input['value'];
        $type = $input['type'] ?? 'text';
        $category = $input['category'] ?? null;
        $description = $input['description'] ?? null;
        
        if ($mysqli) {
            // Check if exists
            $checkStmt = $mysqli->prepare("SELECT id FROM system_settings WHERE setting_key = ?");
            $checkStmt->bind_param('s', $key);
            $checkStmt->execute();
            $checkResult = $checkStmt->get_result();
            
            if ($checkResult->num_rows > 0) {
                // Update
                $updateStmt = $mysqli->prepare("UPDATE system_settings SET setting_value = ?, setting_type = ?, category = ?, description = ?, updated_at = NOW() WHERE setting_key = ?");
                $updateStmt->bind_param('sssss', $value, $type, $category, $description, $key);
                if ($updateStmt->execute()) {
                    ob_end_clean();
                    http_response_code(200);
                    echo json_encode(['status' => 'success', 'message' => 'Setting updated']);
                    exit;
                }
            } else {
                // Insert
                $insertStmt = $mysqli->prepare("INSERT INTO system_settings (setting_key, setting_value, setting_type, category, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?, NOW(), NOW())");
                $insertStmt->bind_param('sssss', $key, $value, $type, $category, $description);
                if ($insertStmt->execute()) {
                    ob_end_clean();
                    http_response_code(201);
                    echo json_encode(['status' => 'success', 'message' => 'Setting created']);
                    exit;
                }
            }
        }
        
        ob_end_clean();
        http_response_code(400);
        echo json_encode(['status' => 'error', 'message' => 'Failed to save setting']);
        exit;
    }

    // If no valid action
    ob_end_clean();
    http_response_code(400);
    echo json_encode(['success' => false, 'status' => 'error', 'message' => 'Invalid action']);
    exit;

} catch (Exception $e) {
    ob_end_clean();
    http_response_code(500);
    echo json_encode(['success' => false, 'status' => 'error', 'message' => 'Server error: ' . $e->getMessage()]);
    exit;
}
?>
