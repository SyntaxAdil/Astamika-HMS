<?php
require_once '../config.php';
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

try {
    $pdo = $db;
    $action = $_GET['action'] ?? '';
    if ($action === 'count') {
        $stmt = $pdo->query('SELECT COUNT(*) as count FROM bills');
        $row = $stmt->fetch();
        echo json_encode(['success' => true, 'count' => (int)$row['count']]);
        exit;
    } elseif ($action === 'revenue') {
        $stmt = $pdo->query('SELECT SUM(total_amount) as revenue FROM bills WHERE payment_status = "paid"');
        $row = $stmt->fetch();
        echo json_encode(['success' => true, 'revenue' => (float)$row['revenue']]);
        exit;
    } elseif ($action === 'list') {
        $stmt = $pdo->query('SELECT * FROM bills');
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo json_encode(['success' => true, 'data' => $rows]);
        exit;
    }
    echo json_encode(['success' => false, 'message' => 'Invalid action']);
} catch (Exception $e) {
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
