<?php
// Updated model path after restructuring to MVC directories
require_once __DIR__ . '/../models/User.php';
session_start();
header('Content-Type: application/json');

// Only teachers allowed
if (!isset($_SESSION['user']) || $_SESSION['user']['role'] !== 'teacher') {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

$userModel = new User();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $term = isset($_GET['search']) ? trim($_GET['search']) : '';
    if ($term === '') {
        echo json_encode(['success' => true, 'users' => []]);
        exit;
    }
    $results = $userModel->searchUsers($term);
    // Filter to students only
    $students = array_filter($results, function($u){ return ($u['role'] ?? '') === 'student'; });
    echo json_encode(['success' => true, 'users' => array_values($students)]);
    exit;
}

http_response_code(405);
echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
?>