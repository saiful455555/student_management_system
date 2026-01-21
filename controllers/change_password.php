<?php
// Updated model path after restructuring to MVC directories
require_once __DIR__ . '/../models/User.php';
session_start();
header('Content-Type: application/json');

if (!isset($_SESSION['user'])) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);
if (!$data || empty($data['oldPassword']) || empty($data['newPassword'])) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Old and new passwords are required']);
    exit;
}
$userModel = new User();
$userId = $_SESSION['user']['id'];
$changed = $userModel->changePassword($userId, $data['oldPassword'], $data['newPassword']);
if ($changed) {
    echo json_encode(['success' => true, 'message' => 'Password changed successfully']);
} else {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Incorrect current password or update failed']);
}
?>