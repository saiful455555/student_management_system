<?php
// Updated model path after restructuring to MVC directories
require_once __DIR__ . '/../models/Document.php';
session_start();
header('Content-Type: application/json');

if (!isset($_SESSION['user']) || $_SESSION['user']['role'] !== 'teacher') {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

$docModel = new Document();
$teacherId = $_SESSION['user']['id'];

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    // Optional filters: course_id, search
    $courseId = isset($_GET['course_id']) ? (int)$_GET['course_id'] : null;
    $search = isset($_GET['search']) ? trim($_GET['search']) : '';

    $docs = $docModel->getDocumentsForTeacher($teacherId);

    // Filter by course
    if ($courseId) {
        $docs = array_filter($docs, function($d) use ($courseId) { return isset($d['course_id']) && (int)$d['course_id'] === (int)$courseId; });
    }

    // Search (student name, filename, course name)
    if ($search !== '') {
        $s = strtolower($search);
        $docs = array_filter($docs, function($d) use ($s) {
            $name = strtolower(($d['first_name'] ?? '') . ' ' . ($d['last_name'] ?? ''));
            $filename = strtolower($d['filename'] ?? '');
            $course = strtolower($d['course_name'] ?? '');
            return strpos($name, $s) !== false || strpos($filename, $s) !== false || strpos($course, $s) !== false;
        });
    }

    echo json_encode(['success' => true, 'documents' => array_values($docs)]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Review a document
    $input = json_decode(file_get_contents('php://input'), true);
    if (!$input || empty($input['doc_id']) || !isset($input['comment'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Invalid request']);
        exit;
    }
    $docId = (int)$input['doc_id'];
    $comment = $input['comment'];
    $updated = $docModel->reviewDocument($docId, $comment);
    if ($updated) {
        echo json_encode(['success' => true, 'message' => 'Document reviewed']);
    } else {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Database error']);
    }
    exit;
}

http_response_code(405);
echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
?>