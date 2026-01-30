<?php
/**
 * ASTAMIKA HMS - Inventory Management API
 * Endpoints for CRUD operations on inventory records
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

class Inventory {
    private $db;
    
    public function __construct($dbConnection) {
        $this->db = $dbConnection;
    }
    
    /**
     * Get all inventory items
     */
    public function getAll($filter = []) {
        try {
            $query = "SELECT * FROM inventory WHERE 1=1";
            
            if (isset($filter['category'])) {
                $query .= " AND category = :category";
            }
            if (isset($filter['status'])) {
                $query .= " AND status = :status";
            }
            if (isset($filter['search'])) {
                $query .= " AND item_name LIKE :search";
            }
            
            $query .= " ORDER BY item_name ASC";
            
            $stmt = $this->db->prepare($query);
            
            if (isset($filter['category'])) {
                $stmt->bindParam(':category', $filter['category']);
            }
            if (isset($filter['status'])) {
                $stmt->bindParam(':status', $filter['status']);
            }
            if (isset($filter['search'])) {
                $search = '%' . $filter['search'] . '%';
                $stmt->bindParam(':search', $search);
            }
            
            $stmt->execute();
            return $stmt->fetchAll(PDO::FETCH_ASSOC);
        } catch (Exception $e) {
            return [];
        }
    }
    
    /**
     * Get item by ID
     */
    public function getById($itemId) {
        try {
            $stmt = $this->db->prepare("SELECT * FROM inventory WHERE id = :id");
            $stmt->bindParam(':id', $itemId, PDO::PARAM_INT);
            $stmt->execute();
            return $stmt->fetch(PDO::FETCH_ASSOC);
        } catch (Exception $e) {
            return null;
        }
    }
    
    /**
     * Create new inventory item
     */
    public function create($data) {
        try {
            $stmt = $this->db->prepare("
                INSERT INTO inventory (
                    item_name, category, quantity, reorder_level, 
                    unit_price, supplier_id, location, expiry_date, status
                ) VALUES (
                    :item_name, :category, :quantity, :reorder_level,
                    :unit_price, :supplier_id, :location, :expiry_date, :status
                )
            ");
            
            $stmt->bindParam(':item_name', $data['item_name']);
            $stmt->bindParam(':category', $data['category']);
            $stmt->bindParam(':quantity', $data['quantity'] ?? 0, PDO::PARAM_INT);
            $stmt->bindParam(':reorder_level', $data['reorder_level'] ?? 10, PDO::PARAM_INT);
            $stmt->bindParam(':unit_price', $data['unit_price']);
            $stmt->bindParam(':supplier_id', $data['supplier_id'] ?? null, PDO::PARAM_INT);
            $stmt->bindParam(':location', $data['location'] ?? null);
            $stmt->bindParam(':expiry_date', $data['expiry_date'] ?? null);
            
            // Determine status based on quantity
            $status = $data['status'] ?? 'available';
            if ($data['quantity'] == 0) {
                $status = 'out_of_stock';
            } elseif ($data['quantity'] <= $data['reorder_level']) {
                $status = 'low_stock';
            }
            $stmt->bindParam(':status', $status);
            
            $stmt->execute();
            return $this->db->lastInsertId();
        } catch (Exception $e) {
            return false;
        }
    }
    
    /**
     * Update inventory item
     */
    public function update($itemId, $data) {
        try {
            $fields = [];
            $params = [':id' => $itemId];
            
            $updateableFields = ['item_name', 'category', 'quantity', 'reorder_level', 
                               'unit_price', 'supplier_id', 'location', 'expiry_date', 'status'];
            
            foreach ($updateableFields as $field) {
                if (isset($data[$field])) {
                    $fields[] = "$field = :$field";
                    $params[":$field"] = $data[$field];
                }
            }
            
            if (empty($fields)) {
                return true;
            }
            
            // Auto-update status based on quantity if quantity was updated
            if (isset($data['quantity'])) {
                $reorderLevel = $data['reorder_level'] ?? null;
                if (!$reorderLevel) {
                    $item = $this->getById($itemId);
                    $reorderLevel = $item['reorder_level'];
                }
                
                if ($data['quantity'] == 0) {
                    $fields[] = "status = 'out_of_stock'";
                } elseif ($data['quantity'] <= $reorderLevel) {
                    $fields[] = "status = 'low_stock'";
                } elseif (!isset($data['status'])) {
                    $fields[] = "status = 'available'";
                }
            }
            
            $query = "UPDATE inventory SET " . implode(", ", $fields) . ", updated_at = NOW() WHERE id = :id";
            $stmt = $this->db->prepare($query);
            return $stmt->execute($params);
        } catch (Exception $e) {
            return false;
        }
    }
    
    /**
     * Delete inventory item
     */
    public function delete($itemId) {
        try {
            $stmt = $this->db->prepare("DELETE FROM inventory WHERE id = :id");
            $stmt->bindParam(':id', $itemId, PDO::PARAM_INT);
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
    
    $inventory = new Inventory($db);
    
    // Parse request
    $action = $_GET['action'] ?? 'list';
    $itemId = $_GET['id'] ?? null;
    
    // Handle requests
    switch ($_SERVER['REQUEST_METHOD']) {
        case 'GET':
            if ($action === 'count') {
                $result = $db->query("SELECT COUNT(*) as count FROM inventory");
                echo json_encode(['status' => 'success', 'data' => $result->fetch(PDO::FETCH_ASSOC)]);
            } elseif ($itemId) {
                $item = $inventory->getById($itemId);
                if ($item) {
                    echo json_encode(['status' => 'success', 'data' => $item]);
                } else {
                    http_response_code(404);
                    echo json_encode(['status' => 'error', 'message' => 'Item not found']);
                }
            } else {
                $filters = [];
                foreach (['category', 'status', 'search'] as $key) {
                    if (isset($_GET[$key])) {
                        $filters[$key] = $_GET[$key];
                    }
                }
                $items = $inventory->getAll($filters);
                echo json_encode(['status' => 'success', 'data' => $items]);
            }
            break;
            
        case 'POST':
            $input = json_decode(file_get_contents('php://input'), true);
            if ($action === 'create') {
                $itemId = $inventory->create($input);
                if ($itemId) {
                    http_response_code(201);
                    echo json_encode(['status' => 'success', 'data' => ['id' => $itemId]]);
                } else {
                    http_response_code(400);
                    echo json_encode(['status' => 'error', 'message' => 'Failed to create item']);
                }
            } else {
                http_response_code(400);
                echo json_encode(['status' => 'error', 'message' => 'Invalid action']);
            }
            break;
            
        case 'PUT':
            $input = json_decode(file_get_contents('php://input'), true);
            if ($itemId && $inventory->update($itemId, $input)) {
                echo json_encode(['status' => 'success', 'message' => 'Item updated']);
            } else {
                http_response_code(400);
                echo json_encode(['status' => 'error', 'message' => 'Failed to update item']);
            }
            break;
            
        case 'DELETE':
            if ($itemId && $inventory->delete($itemId)) {
                echo json_encode(['status' => 'success', 'message' => 'Item deleted']);
            } else {
                http_response_code(400);
                echo json_encode(['status' => 'error', 'message' => 'Failed to delete item']);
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
