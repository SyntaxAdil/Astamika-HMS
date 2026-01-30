<?php
/**
 * ASTAMIKA HMS - Billing Management API
 * Endpoints for CRUD operations on billing records
 */

ob_start();
error_reporting(0);
ini_set('display_errors', 0);

require_once '../config.php';

// Set JSON response headers
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

// Handle OPTIONS preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    ob_end_clean();
    exit;
}

ob_clean();

class Billing {
    private $db;
    
    public function __construct($dbConnection) {
        $this->db = $dbConnection;
    }
    
    /**
     * Get all bills
     */
    public function getAll($filter = []) {
        try {
            $query = "SELECT * FROM bills WHERE 1=1";
            
            if (isset($filter['patient_id'])) {
                $query .= " AND patient_id = :patient_id";
            }
            if (isset($filter['status'])) {
                $query .= " AND payment_status = :status";
            }
            if (isset($filter['date_from'])) {
                $query .= " AND bill_date >= :date_from";
            }
            if (isset($filter['date_to'])) {
                $query .= " AND bill_date <= :date_to";
            }
            
            $query .= " ORDER BY bill_date DESC LIMIT 100";
            
            $stmt = $this->db->prepare($query);
            
            if (isset($filter['patient_id'])) {
                $stmt->bindParam(':patient_id', $filter['patient_id'], PDO::PARAM_INT);
            }
            if (isset($filter['status'])) {
                $stmt->bindParam(':status', $filter['status']);
            }
            if (isset($filter['date_from'])) {
                $stmt->bindParam(':date_from', $filter['date_from']);
            }
            if (isset($filter['date_to'])) {
                $stmt->bindParam(':date_to', $filter['date_to']);
            }
            
            $stmt->execute();
            return $stmt->fetchAll(PDO::FETCH_ASSOC);
        } catch (Exception $e) {
            return [];
        }
    }
    
    /**
     * Get bill by ID
     */
    public function getById($billId) {
        try {
            $stmt = $this->db->prepare("
                SELECT b.*, p.first_name, p.last_name, p.email, p.phone
                FROM bills b
                LEFT JOIN patients p ON b.patient_id = p.id
                WHERE b.id = :id
            ");
            $stmt->bindParam(':id', $billId, PDO::PARAM_INT);
            $stmt->execute();
            return $stmt->fetch(PDO::FETCH_ASSOC);
        } catch (Exception $e) {
            return null;
        }
    }
    
    /**
     * Create new bill
     */
    public function create($data) {
        try {
            // Calculate tax and total
            $subtotal = $data['amount_subtotal'] ?? 0;
            $discount = $data['discount_amount'] ?? 0;
            $taxPercent = $data['tax_percentage'] ?? 5;
            $taxAmount = ($subtotal - $discount) * ($taxPercent / 100);
            $totalAmount = $subtotal - $discount + $taxAmount;
            
            // Generate bill number
            $billNumber = 'BILL-' . date('Ymd') . '-' . strtoupper(substr(md5(uniqid()), 0, 8));
            
            $stmt = $this->db->prepare("
                INSERT INTO bills (
                    bill_number, patient_id, appointment_id, bill_date, due_date,
                    amount_subtotal, discount_percentage, discount_amount,
                    tax_percentage, tax_amount, total_amount, payment_status,
                    payment_method, notes, created_by
                ) VALUES (
                    :bill_number, :patient_id, :appointment_id, :bill_date, :due_date,
                    :subtotal, :discount_pct, :discount_amt,
                    :tax_pct, :tax_amt, :total, :status,
                    :method, :notes, :created_by
                )
            ");
            
            $stmt->bindParam(':bill_number', $billNumber);
            $stmt->bindParam(':patient_id', $data['patient_id'], PDO::PARAM_INT);
            $stmt->bindParam(':appointment_id', $data['appointment_id'] ?? null, PDO::PARAM_INT);
            $stmt->bindParam(':bill_date', $data['bill_date'] ?? date('Y-m-d'));
            $stmt->bindParam(':due_date', $data['due_date'] ?? null);
            $stmt->bindParam(':subtotal', $subtotal);
            $stmt->bindParam(':discount_pct', $data['discount_percentage'] ?? 0);
            $stmt->bindParam(':discount_amt', $discount);
            $stmt->bindParam(':tax_pct', $taxPercent);
            $stmt->bindParam(':tax_amt', $taxAmount);
            $stmt->bindParam(':total', $totalAmount);
            $stmt->bindParam(':status', $data['payment_status'] ?? 'pending');
            $stmt->bindParam(':method', $data['payment_method'] ?? 'cash');
            $stmt->bindParam(':notes', $data['notes'] ?? null);
            $stmt->bindParam(':created_by', $data['created_by'] ?? null, PDO::PARAM_INT);
            
            $stmt->execute();
            return $this->db->lastInsertId();
        } catch (Exception $e) {
            return false;
        }
    }
    
    /**
     * Update bill
     */
    public function update($billId, $data) {
        try {
            $fields = [];
            $params = [':id' => $billId];
            
            $updateableFields = ['amount_subtotal', 'discount_percentage', 'discount_amount', 
                               'tax_percentage', 'tax_amount', 'total_amount', 'payment_status', 
                               'payment_method', 'notes'];
            
            foreach ($updateableFields as $field) {
                if (isset($data[$field])) {
                    $fields[] = "$field = :$field";
                    $params[":$field"] = $data[$field];
                }
            }
            
            if (empty($fields)) {
                return true;
            }
            
            $query = "UPDATE bills SET " . implode(", ", $fields) . ", updated_at = NOW() WHERE id = :id";
            $stmt = $this->db->prepare($query);
            return $stmt->execute($params);
        } catch (Exception $e) {
            return false;
        }
    }
    
    /**
     * Delete bill
     */
    public function delete($billId) {
        try {
            $stmt = $this->db->prepare("DELETE FROM bills WHERE id = :id");
            $stmt->bindParam(':id', $billId, PDO::PARAM_INT);
            return $stmt->execute();
        } catch (Exception $e) {
            return false;
        }
    }
}

// Initialize database connection
try {
    $db = new PDO(
        "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=" . DB_CHARSET,
        DB_USER,
        DB_PASS,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
    );
    
    $billing = new Billing($db);
    
    // Parse request
    $action = $_GET['action'] ?? 'list';
    $billId = $_GET['id'] ?? null;
    
    // Handle requests
    switch ($_SERVER['REQUEST_METHOD']) {
        case 'GET':
            if ($action === 'count') {
                $result = $db->query("SELECT COUNT(*) as count FROM bills");
                echo json_encode(['status' => 'success', 'data' => $result->fetch(PDO::FETCH_ASSOC)]);
            } elseif ($billId) {
                $bill = $billing->getById($billId);
                if ($bill) {
                    echo json_encode(['status' => 'success', 'data' => $bill]);
                } else {
                    http_response_code(404);
                    echo json_encode(['status' => 'error', 'message' => 'Bill not found']);
                }
            } else {
                $filters = [];
                foreach (['patient_id', 'status', 'date_from', 'date_to'] as $key) {
                    if (isset($_GET[$key])) {
                        $filters[$key] = $_GET[$key];
                    }
                }
                $bills = $billing->getAll($filters);
                echo json_encode(['status' => 'success', 'data' => $bills]);
            }
            break;
            
        case 'POST':
            $input = json_decode(file_get_contents('php://input'), true);
            if ($action === 'create') {
                $billId = $billing->create($input);
                if ($billId) {
                    http_response_code(201);
                    echo json_encode(['status' => 'success', 'data' => ['id' => $billId]]);
                } else {
                    http_response_code(400);
                    echo json_encode(['status' => 'error', 'message' => 'Failed to create bill']);
                }
            } else {
                http_response_code(400);
                echo json_encode(['status' => 'error', 'message' => 'Invalid action']);
            }
            break;
            
        case 'PUT':
            $input = json_decode(file_get_contents('php://input'), true);
            if ($billId && $billing->update($billId, $input)) {
                echo json_encode(['status' => 'success', 'message' => 'Bill updated']);
            } else {
                http_response_code(400);
                echo json_encode(['status' => 'error', 'message' => 'Failed to update bill']);
            }
            break;
            
        case 'DELETE':
            if ($billId && $billing->delete($billId)) {
                echo json_encode(['status' => 'success', 'message' => 'Bill deleted']);
            } else {
                http_response_code(400);
                echo json_encode(['status' => 'error', 'message' => 'Failed to delete bill']);
            }
            break;
            
        default:
            http_response_code(405);
            echo json_encode(['status' => 'error', 'message' => 'Method not allowed']);
    }
    
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Database error']);
}

ob_end_flush();
?>
