<?php
// StudentController now resides in the same controllers directory
require_once __DIR__ . '/StudentController.php';
session_start();
header('Content-Type: application/json');

// Ensure the user is logged in before accessing grade data
if (!isset($_SESSION['user'])) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

// Instantiate the controller which will orchestrate calls to the models
$controller = new StudentController();
$userId = $_SESSION['user']['id'];

// Only GET is allowed on this endpoint
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    // Return list of semesters for which the user has grades if requested
    if (isset($_GET['semesters'])) {
        $semesters = $controller->getSemesters($userId);
        echo json_encode(['success' => true, 'semesters' => $semesters]);
        exit;
    }
    // Filter grades by a specific semester if provided
    if (isset($_GET['semester'])) {
        $semester = $_GET['semester'];
        $grades = $controller->getGrades($userId, $semester);
        $gpa = $controller->getGpa($userId, $semester);
        echo json_encode(['success' => true, 'grades' => $grades, 'gpa' => $gpa]);
        exit;
    }
    // Default: return all grades and cumulative GPA
    $grades = $controller->getGrades($userId);
    $gpa = $controller->getGpa($userId);
    echo json_encode(['success' => true, 'grades' => $grades, 'gpa' => $gpa]);
    exit;
}

http_response_code(405);
echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
?>