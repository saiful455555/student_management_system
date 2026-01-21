<?php
// Updated model paths after restructuring to MVC directories
require_once __DIR__ . '/../models/Attendance.php';
require_once __DIR__ . '/../models/Course.php';
session_start();
header('Content-Type: application/json');

// Validate session and role
if (!isset($_SESSION['user']) || $_SESSION['user']['role'] !== 'teacher') {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

$teacherId = $_SESSION['user']['id'];
$courseModel = new Course();
$attendanceModel = new Attendance();

// Helper: check if teacher teaches the course
function teacherTeachesCourse($courseModel, $teacherId, $courseId): bool {
    $course = $courseModel->findById((int)$courseId);
    return $course && ((int)$course['teacher_id'] === (int)$teacherId);
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $courseId = isset($_GET['course_id']) ? (int)$_GET['course_id'] : 0;
    $date = isset($_GET['date']) ? $_GET['date'] : date('Y-m-d');
    if (!$courseId || !teacherTeachesCourse($courseModel, $teacherId, $courseId)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Invalid course']);
        exit;
    }
    $records = $attendanceModel->getCourseAttendance($courseId, $date);
    echo json_encode(['success' => true, 'attendance' => $records]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    if (!$input || empty($input['course_id']) || empty($input['date']) || empty($input['records'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Invalid request']);
        exit;
    }
    $courseId = (int)$input['course_id'];
    $date = $input['date'];
    $records = $input['records'];
    if (!teacherTeachesCourse($courseModel, $teacherId, $courseId)) {
        http_response_code(403);
        echo json_encode(['success' => false, 'message' => 'You do not teach this course']);
        exit;
    }
    $saved = $attendanceModel->recordAttendance($courseId, $date, $records);
    if ($saved) {
        echo json_encode(['success' => true, 'message' => 'Attendance recorded']);
    } else {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Database error']);
    }
    exit;
}

http_response_code(405);
echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
?>