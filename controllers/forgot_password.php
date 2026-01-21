<?php
// Updated model path after restructuring to MVC directories
require_once __DIR__ . '/../models/User.php';
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);
if (!$data || empty($data['email']) || empty($data['newPassword'])) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Email and new password are required']);
    exit;
}
$userModel = new User();
$user = $userModel->findByEmail($data['email']);
if (!$user) {
    http_response_code(404);
    echo json_encode(['success' => false, 'message' => 'Email not found']);
    exit;
}
if ($userModel->resetPasswordByEmail($data['email'], $data['newPassword'])) {
    echo json_encode(['success' => true, 'message' => 'Password reset successfully']);
} else {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Password reset failed']);
}
?>