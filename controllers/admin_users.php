<?php
require_once __DIR__ . '/../models/User.php';
session_start();
header('Content-Type: application/json');

// Only allow admins
if (!isset($_SESSION['user']) || $_SESSION['user']['role'] !== 'admin') {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

$userModel = new User();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    // If role filter provided, return all users of that role
    if (isset($_GET['role']) && in_array($_GET['role'], ['student','teacher','admin'])) {
        $roleUsers = $userModel->getUsersByRole($_GET['role']);
        echo json_encode(['success' => true, 'users' => $roleUsers]);
        exit;
    }
    $term = isset($_GET['search']) ? trim($_GET['search']) : '';
    if ($term === '') {
        echo json_encode(['success' => true, 'users' => []]);
    } else {
        $results = $userModel->searchUsers($term);
        echo json_encode(['success' => true, 'users' => $results]);
    }
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    if (!$input || empty($input['user_id']) || !isset($input['data'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Invalid data']);
        exit;
    }
    $userId = (int)$input['user_id'];
    $data = $input['data'];
    // Do not allow admin to change password via this endpoint
    unset($data['password']);
    $updated = $userModel->adminUpdateUser($userId, $data);
    if ($updated) {
        echo json_encode(['success' => true, 'message' => 'User updated']);
    } else {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Update failed']);
    }
    exit;
}

http_response_code(405);
echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
?>