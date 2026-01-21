<?php
// Updated model path after restructuring to MVC directories
require_once __DIR__ . '/../models/Attendance.php';
session_start();
header('Content-Type: application/json');

if (!isset($_SESSION['user'])) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

$attendanceModel = new Attendance();
$userId = $_SESSION['user']['id'];

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $records = $attendanceModel->getUserAttendance($userId);
    echo json_encode(['success' => true, 'attendance' => $records]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    if (!$data || empty($data['attendanceId']) || empty($data['excuse'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Invalid request']);
        exit;
    }
    $updated = $attendanceModel->submitExcuse((int)$data['attendanceId'], $data['excuse']);
    if ($updated) {
        echo json_encode(['success' => true, 'message' => 'Excuse submitted']);
    } else {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Update failed']);
    }
    exit;
}

http_response_code(405);
echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
?>