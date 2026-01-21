<?php
// Updated model path after restructuring to MVC directories
require_once __DIR__ . '/../models/Payment.php';
require_once __DIR__ . '/../config/database.php';
session_start();
header('Content-Type: application/json');

if (!isset($_SESSION['user'])) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

$paymentModel = new Payment();
$userId = $_SESSION['user']['id'];

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $payments = $paymentModel->getPayments($userId);
    $balance = $paymentModel->getOutstandingBalance($userId);
    echo json_encode(['success' => true, 'payments' => $payments, 'balance' => $balance]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    if (!$data || empty($data['amount']) || empty($data['method'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Invalid request']);
        exit;
    }
    // Insert a payment record. This is a mock payment; integration with real payment gateway is omitted.
    $conn = Database::getConnection();
    $stmt = $conn->prepare('INSERT INTO payments (user_id, amount, date, method, status) VALUES (?, ?, NOW(), ?, "Paid")');
    if (!$stmt) {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Database error']);
        exit;
    }
    $stmt->bind_param('ids', $userId, $data['amount'], $data['method']);
    if ($stmt->execute()) {
        echo json_encode(['success' => true, 'message' => 'Payment recorded']);
    } else {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Payment failed']);
    }
    exit;
}

http_response_code(405);
echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
?>