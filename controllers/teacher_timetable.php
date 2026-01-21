<?php
// Updated model path after restructuring to MVC directories
require_once __DIR__ . '/../models/Course.php';
session_start();
header('Content-Type: application/json');

if (!isset($_SESSION['user']) || $_SESSION['user']['role'] !== 'teacher') {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

$courseModel = new Course();
$teacherId = $_SESSION['user']['id'];

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $courses = $courseModel->getCoursesByTeacher($teacherId);
    // return minimal schedule info
    $schedule = [];
    foreach ($courses as $course) {
        $schedule[] = [
            'course_id' => $course['id'],
            'course_name' => $course['name'],
            'day_of_week' => $course['day_of_week'],
            'start_time' => $course['start_time'],
            'end_time' => $course['end_time'],
            'room' => $course['room']
        ];
    }
    echo json_encode(['success' => true, 'schedule' => $schedule]);
    exit;
}

http_response_code(405);
echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
?>