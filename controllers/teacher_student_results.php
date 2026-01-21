<?php
// Updated model paths after restructuring to MVC directories
require_once __DIR__ . '/../models/Grade.php';
require_once __DIR__ . '/../models/Course.php';
session_start();
header('Content-Type: application/json');

// Only teachers
if (!isset($_SESSION['user']) || $_SESSION['user']['role'] !== 'teacher') {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

$gradeModel = new Grade();
$courseModel = new Course();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (!isset($_GET['user_id'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'User ID required']);
        exit;
    }
    $userId = (int)$_GET['user_id'];
    $semester = isset($_GET['semester']) ? trim($_GET['semester']) : null;

    $grades = $semester ? $gradeModel->getUserGradesBySemester($userId, $semester) : $gradeModel->getUserGrades($userId);
    $gpa = $semester ? $gradeModel->calculateGpaBySemester($userId, $semester) : $gradeModel->calculateGpa($userId);
    $semesters = $gradeModel->getSemestersForUser($userId);

    // grade rows already include course_id (if available from model)
    foreach ($grades as &$g) {
        $g['course_id'] = $g['course_id'] ?? null;
    }

    echo json_encode(['success' => true, 'grades' => $grades, 'gpa' => $gpa, 'semesters' => $semesters]);
    exit;
}

http_response_code(405);
echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
?>