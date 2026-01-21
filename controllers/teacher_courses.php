<?php
// Updated model path after restructuring to MVC directories
require_once __DIR__ . '/../models/Course.php';
session_start();
header('Content-Type: application/json');

// Ensure the user is logged in and is a teacher
if (!isset($_SESSION['user']) || $_SESSION['user']['role'] !== 'teacher') {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

$courseModel = new Course();
$teacherId = $_SESSION['user']['id'];

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $courses = $courseModel->getCoursesByTeacher($teacherId);
    echo json_encode(['success' => true, 'courses' => $courses]);
    exit;
}

http_response_code(405);
echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
?>