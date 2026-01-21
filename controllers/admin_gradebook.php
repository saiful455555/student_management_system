<?php
// Updated model paths after restructuring to MVC directories
require_once __DIR__ . '/../models/Grade.php';
require_once __DIR__ . '/../models/Course.php';
session_start();
header('Content-Type: application/json');

if (!isset($_SESSION['user']) || $_SESSION['user']['role'] !== 'admin') {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

$gradeModel = new Grade();
$courseModel = new Course();

// Export to CSV helper
function outputCsv($grades, $courseName)
{
    header('Content-Type: text/csv');
    header('Content-Disposition: attachment; filename="gradebook_' . preg_replace('/\s+/', '_', strtolower($courseName)) . '.csv"');
    $out = fopen('php://output', 'w');
    // Header
    fputcsv($out, ['User ID', 'First Name', 'Last Name', 'Grade', 'Feedback']);
    foreach ($grades as $row) {
        fputcsv($out, [$row['user_id'], $row['first_name'], $row['last_name'], $row['grade'], $row['feedback']]);
    }
    fclose($out);
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (!isset($_GET['course_id'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Course ID required']);
        exit;
    }
    $courseId = (int)$_GET['course_id'];
    $grades = $gradeModel->getCourseGrades($courseId);
    $avg = $gradeModel->calculateCourseAverage($courseId);
    // Check if export requested
    if (isset($_GET['export']) && $_GET['export'] === 'csv') {
        $course = $courseModel->findById($courseId);
        $courseName = $course ? $course['name'] : 'course';
        outputCsv($grades, $courseName);
        exit;
    }
    echo json_encode(['success' => true, 'grades' => $grades, 'average' => $avg]);
    exit;
}

http_response_code(405);
echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
?>