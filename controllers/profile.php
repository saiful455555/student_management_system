<?php
// Updated model path after restructuring to MVC directories
require_once __DIR__ . '/../models/User.php';
session_start();
header('Content-Type: application/json');

// Ensure user is logged in
if (!isset($_SESSION['user'])) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

$userModel = new User();
$userId = $_SESSION['user']['id'];

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    // Fetch fresh data from DB
    $user = $userModel->findByEmail($_SESSION['user']['email']);
    if ($user) {
        unset($user['password']);
        echo json_encode(['success' => true, 'user' => $user]);
    } else {
        http_response_code(404);
        echo json_encode(['success' => false, 'message' => 'User not found']);
    }
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    if (!$data) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Invalid data']);
        exit;
    }
    $success = $userModel->updateProfile($userId, $data);
    if ($success) {
        // Update session user values
        $_SESSION['user'] = array_merge($_SESSION['user'], $data);
        echo json_encode(['success' => true, 'message' => 'Profile updated']);
    } else {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Update failed']);
    }
    exit;
}

// Unsupported method
http_response_code(405);
echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
?>