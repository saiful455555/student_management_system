<?php
// Updated model paths after restructuring to MVC directories
require_once __DIR__ . '/../models/Course.php';
require_once __DIR__ . '/../models/Enrollment.php';
require_once __DIR__ . '/../models/Grade.php';
require_once __DIR__ . '/../models/Attendance.php';
require_once __DIR__ . '/../models/Document.php';
session_start();
header('Content-Type: application/json');

if (!isset($_SESSION['user']) || $_SESSION['user']['role'] !== 'teacher') {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

$teacherId = $_SESSION['user']['id'];
$teacherInfo = [
    'id' => $teacherId,
    'name' => trim(($_SESSION['user']['first_name'] ?? '') . ' ' . ($_SESSION['user']['last_name'] ?? '')),
    'email' => $_SESSION['user']['email'] ?? ''
];

$courseModel = new Course();
$enrollModel = new Enrollment();
$gradeModel = new Grade();
$attendanceModel = new Attendance();
$docModel = new Document();

$courses = $courseModel->getCoursesByTeacher($teacherId);
$courseDetails = [];
foreach ($courses as $c) {
    $courseId = (int)$c['id'];
    $enrollments = $enrollModel->getEnrollmentsByCourse($courseId);
    $grades = $gradeModel->getCourseGrades($courseId);
    $attendanceSummary = $attendanceModel->getAttendanceSummary($courseId);
    $avg = $gradeModel->calculateCourseAverage($courseId);

    $courseDetails[] = array_merge($c, [
        'enrollments' => $enrollments,
        'grades' => $grades,
        'attendance_summary' => $attendanceSummary,
        'average_grade' => $avg
    ]);
}

$documents = $docModel->getDocumentsForTeacher($teacherId);

$response = [
    'success' => true,
    'teacher' => $teacherInfo,
    'courses' => $courseDetails,
    'documents' => $documents,
    'generated_at' => date(DATE_ATOM)
];

echo json_encode($response);
exit;
?>