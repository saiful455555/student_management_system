<?php
// StudentController now resides in the same controllers directory
require_once __DIR__ . '/StudentController.php';
session_start();
header('Content-Type: application/json');

// instantiate the student controller to encapsulate course logic
$controller = new StudentController();

// GET requests can either return all courses or the currently enrolled courses
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    // If the 'enrolled' flag is set and the user is logged in, return only the courses the user is enrolled in
    if (isset($_GET['enrolled']) && $_GET['enrolled'] && isset($_SESSION['user'])) {
        $userId = $_SESSION['user']['id'];
        $courses = $controller->getUserCourses($userId);
        echo json_encode(['success' => true, 'courses' => $courses]);
        exit;
    }
    // Otherwise return all courses
    echo json_encode(['success' => true, 'courses' => $controller->getCourses()]);
    exit;
}

// For registration user must be logged in
if (!isset($_SESSION['user'])) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    if (!$data || !isset($data['courseIds']) || !is_array($data['courseIds'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Invalid request']);
        exit;
    }
    $userId = $_SESSION['user']['id'];
    $result = $controller->registerCourses($userId, $data['courseIds']);
    if ($result['success']) {
        echo json_encode($result);
    } else {
        http_response_code(409);
        echo json_encode($result);
    }
    exit;
}

// DELETE request to drop a course
if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    $data = json_decode(file_get_contents('php://input'), true);
    if (!$data || !isset($data['courseId'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Invalid request']);
        exit;
    }
    $userId = $_SESSION['user']['id'];
    $courseId = (int)$data['courseId'];
    $ok = $controller->dropCourse($userId, $courseId);
    if ($ok) {
        echo json_encode(['success' => true, 'message' => 'Course dropped successfully']);
    } else {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Could not drop course']);
    }
    exit;
}

http_response_code(405);
echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
?>