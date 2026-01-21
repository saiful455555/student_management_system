<?php
// Updated model paths after restructuring to MVC directories
require_once __DIR__ . '/../models/Grade.php';
require_once __DIR__ . '/../models/Course.php';
session_start();
header('Content-Type: application/json');

if (!isset($_SESSION['user']) || $_SESSION['user']['role'] !== 'teacher') {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

$teacherId = $_SESSION['user']['id'];
$courseModel = new Course();
$gradeModel = new Grade();

function teacherTeachesCourseGrade($courseModel, $teacherId, $courseId): bool {
    $course = $courseModel->findById((int)$courseId);
    return $course && ((int)$course['teacher_id'] === (int)$teacherId);
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    // Expect course_id param
    if (!isset($_GET['course_id'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Course ID required']);
        exit;
    }
    $courseId = (int)$_GET['course_id'];
    if (!teacherTeachesCourseGrade($courseModel, $teacherId, $courseId)) {
        http_response_code(403);
        echo json_encode(['success' => false, 'message' => 'Unauthorized course']);
        exit;
    }
    $grades = $gradeModel->getCourseGrades($courseId);
    $avg = $gradeModel->calculateCourseAverage($courseId);
    echo json_encode(['success' => true, 'grades' => $grades, 'average' => $avg]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Create or update grade
    $input = json_decode(file_get_contents('php://input'), true);
    if (!$input || empty($input['course_id']) || empty($input['user_id']) || !isset($input['grade'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Invalid data']);
        exit;
    }
    $courseId = (int)$input['course_id'];
    $userId = (int)$input['user_id'];
    $gradeVal = (float)$input['grade'];
    $feedback = $input['feedback'] ?? '';
    if (!teacherTeachesCourseGrade($courseModel, $teacherId, $courseId)) {
        http_response_code(403);
        echo json_encode(['success' => false, 'message' => 'Unauthorized course']);
        exit;
    }
    $saved = $gradeModel->saveGrade($userId, $courseId, $gradeVal, $feedback);
    if ($saved) {
        echo json_encode(['success' => true, 'message' => 'Grade saved']);
    } else {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Database error']);
    }
    exit;
}

http_response_code(405);
echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
?>