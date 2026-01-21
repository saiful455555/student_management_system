<?php
// Updated model paths after restructuring to MVC directories
require_once __DIR__ . '/../models/Attendance.php';
require_once __DIR__ . '/../models/Grade.php';
require_once __DIR__ . '/../models/Course.php';
session_start();
header('Content-Type: application/json');

if (!isset($_SESSION['user']) || $_SESSION['user']['role'] !== 'teacher') {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

$attendanceModel = new Attendance();
$gradeModel = new Grade();
$courseModel = new Course();
$teacherId = $_SESSION['user']['id'];

function teacherOwnsCourse($courseModel, $teacherId, $courseId): bool {
    $course = $courseModel->findById((int)$courseId);
    return $course && ((int)$course['teacher_id'] === (int)$teacherId);
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (!isset($_GET['course_id'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Course ID required']);
        exit;
    }
    $courseId = (int)$_GET['course_id'];
    if (!teacherOwnsCourse($courseModel, $teacherId, $courseId)) {
        http_response_code(403);
        echo json_encode(['success' => false, 'message' => 'Unauthorized course']);
        exit;
    }
    // Attendance summary per student
    $attendanceSummary = $attendanceModel->getAttendanceSummary($courseId);
    // Course average grade
    $avgGrade = $gradeModel->calculateCourseAverage($courseId);
    echo json_encode([
        'success' => true,
        'attendance_summary' => $attendanceSummary,
        'average_grade' => $avgGrade
    ]);
    exit;
}

http_response_code(405);
echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
?>