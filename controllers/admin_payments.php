<?php
// Updated model path after restructuring to MVC directories
require_once __DIR__ . '/../models/Payment.php';
session_start();
header('Content-Type: application/json');

if (!isset($_SESSION['user']) || $_SESSION['user']['role'] !== 'admin') {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

$paymentModel = new Payment();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    // If user_id provided, return payment history and outstanding
    if (isset($_GET['user_id'])) {
        $userId = (int)$_GET['user_id'];
        $history = $paymentModel->getPayments($userId);
        $balance = $paymentModel->getOutstandingBalance($userId);
        echo json_encode(['success' => true, 'payments' => $history, 'outstanding' => $balance]);
        exit;
    }
    // If 'all' param requested, return all payments log
    if (isset($_GET['all'])) {
        $allPayments = $paymentModel->getAllPayments();
        echo json_encode(['success' => true, 'payments' => $allPayments]);
        exit;
    }
    // Default: return summary per student
    $summary = $paymentModel->getPaymentSummary();
    echo json_encode(['success' => true, 'summary' => $summary]);
    exit;
}

http_response_code(405);
echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
?>