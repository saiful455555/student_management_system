<?php
// Updated model paths after restructuring to MVC directories
require_once __DIR__ . '/../models/Attendance.php';
require_once __DIR__ . '/../models/Course.php';
session_start();
header('Content-Type: application/json');

if (!isset($_SESSION['user']) || $_SESSION['user']['role'] !== 'admin') {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

$attendanceModel = new Attendance();
$courseModel = new Course();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (isset($_GET['course_id'])) {
        $courseId = (int)$_GET['course_id'];
        $summary = $attendanceModel->getAttendanceSummary($courseId);
        echo json_encode(['success' => true, 'course_id' => $courseId, 'summary' => $summary]);
        exit;
    } else {
        // Summaries for all courses
        $courses = $courseModel->getAll();
        $reports = [];
        foreach ($courses as $course) {
            $summary = $attendanceModel->getAttendanceSummary($course['id']);
            $reports[] = [
                'course_id' => $course['id'],
                'course_name' => $course['name'],
                'summary' => $summary
            ];
        }
        echo json_encode(['success' => true, 'reports' => $reports]);
        exit;
    }
}

http_response_code(405);
echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
?>