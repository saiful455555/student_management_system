<?php
// Updated model path after restructuring to MVC directories
require_once __DIR__ . '/../models/ParentModel.php';
session_start();
header('Content-Type: application/json');

if (!isset($_SESSION['user']) || $_SESSION['user']['role'] !== 'admin') {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

$parentModel = new ParentModel();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $studentId = isset($_GET['student_id']) ? (int)$_GET['student_id'] : null;
    $parents = $parentModel->getParents($studentId);
    echo json_encode(['success' => true, 'parents' => $parents]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    if (!$input) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Invalid request']);
        exit;
    }
    $mode = $input['mode'] ?? 'create';
    if ($mode === 'create') {
        if (empty($input['student_id']) || empty($input['name']) || empty($input['email'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Missing fields']);
            exit;
        }
        $created = $parentModel->createParent((int)$input['student_id'], $input['name'], $input['email'], $input['phone'] ?? '');
        if ($created) {
            echo json_encode(['success' => true, 'message' => 'Parent created']);
        } else {
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Database error']);
        }
        exit;
    }
    if ($mode === 'update') {
        if (empty($input['parent_id']) || empty($input['data'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Missing fields for update']);
            exit;
        }
        $updated = $parentModel->updateParent((int)$input['parent_id'], $input['data']);
        if ($updated) {
            echo json_encode(['success' => true, 'message' => 'Parent updated']);
        } else {
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Update failed']);
        }
        exit;
    }
    if ($mode === 'delete') {
        if (empty($input['parent_id'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Missing parent_id for deletion']);
            exit;
        }
        $deleted = $parentModel->deleteParent((int)$input['parent_id']);
        if ($deleted) {
            echo json_encode(['success' => true, 'message' => 'Parent deleted']);
        } else {
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Delete failed']);
        }
        exit;
    }
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Invalid action']);
    exit;
}

http_response_code(405);
echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
?>