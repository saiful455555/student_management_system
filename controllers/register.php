<?php
// Updated model path after restructuring to MVC directories
require_once __DIR__ . '/../models/User.php';
header('Content-Type: application/json');

// Only allow POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
    exit;
}

// Capture JSON input
$data = json_decode(file_get_contents('php://input'), true);
if (!$data) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Invalid JSON']);
    exit;
}

// Validate mandatory fields
$required = ['first_name', 'last_name', 'email', 'age', 'blood_group', 'department', 'address', 'password'];
foreach ($required as $field) {
    if (empty($data[$field])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'message' => 'Missing required field: ' . $field]);
        exit;
    }
}

$userModel = new User();
$result = $userModel->register($data);
if ($result['success']) {
    http_response_code(201);
} else {
    http_response_code(409);
}
echo json_encode($result);
?>