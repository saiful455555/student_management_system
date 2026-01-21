<?php
// Updated model path after restructuring to MVC directories
require_once __DIR__ . '/../models/Enrollment.php';
session_start();
header('Content-Type: application/json');

if (!isset($_SESSION['user']) || $_SESSION['user']['role'] !== 'admin') {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

$enrollmentModel = new Enrollment();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $pending = $enrollmentModel->getPendingEnrollments();
    echo json_encode(['success' => true, 'enrollments' => $pending]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    if (!$input || empty($input['enrollment_id']) || empty($input['status'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Invalid data']);
        exit;
    }
    $enrollmentId = (int)$input['enrollment_id'];
    $status = $input['status'];
    $updated = $enrollmentModel->updateEnrollmentStatus($enrollmentId, $status);
    if ($updated) {
        echo json_encode(['success' => true, 'message' => 'Enrollment updated']);
    } else {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Update failed']);
    }
    exit;
}

http_response_code(405);
echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
?>