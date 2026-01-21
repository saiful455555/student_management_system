<?php
// Updated model path after restructuring to MVC directories
require_once __DIR__ . '/../models/User.php';
session_start();
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
    exit;
}

// Accept either JSON body or standard form POST
$raw = file_get_contents('php://input');
$data = json_decode($raw, true);
if (!$data) {
    // fallback to $_POST if JSON decode failed
    $data = $_POST ?? [];
}

if (empty($data['email']) || empty($data['password'])) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Email and password are required']);
    exit;
}

try {
    $userModel = new User();
    $user = $userModel->login($data['email'], $data['password']);
    if ($user) {
        // Store user in session
        $_SESSION['user'] = $user;
        // Return role and sanitized user data
        echo json_encode(['success' => true, 'user' => $user]);
        exit;
    }
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Invalid email or password']);
} catch (Throwable $e) {
    // Log internal error for debugging and return generic message
    error_log('Login error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Server error. Please try again later.']);
}
?>