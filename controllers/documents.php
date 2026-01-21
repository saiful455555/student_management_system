<?php
// Updated model path after restructuring to MVC directories
require_once __DIR__ . '/../models/Document.php';
session_start();
header('Content-Type: application/json');

if (!isset($_SESSION['user'])) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

$documentModel = new Document();
$userId = $_SESSION['user']['id'];

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $docs = $documentModel->getUserDocuments($userId);
    echo json_encode(['success' => true, 'documents' => $docs]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // For file uploads use multipart/form-data, not JSON
    if (!isset($_FILES['file'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'No file uploaded']);
        exit;
    }
    $file = $_FILES['file'];
    if ($file['error'] !== UPLOAD_ERR_OK) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'File upload error']);
        exit;
    }
    $uploadDir = __DIR__ . '/../uploads/';
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0755, true);
    }
    $ext = pathinfo($file['name'], PATHINFO_EXTENSION);
    $uniqueName = 'doc_' . time() . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
    $filePath = $uploadDir . $uniqueName;
    if (move_uploaded_file($file['tmp_name'], $filePath)) {
        // Save document record to DB
        $description = $_POST['description'] ?? '';
        $saved = $documentModel->saveDocument($userId, $file['name'], $uniqueName, $description);
        if ($saved) {
            echo json_encode(['success' => true, 'message' => 'File uploaded successfully']);
        } else {
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Database error']);
        }
    } else {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Failed to move file']);
    }
    exit;
}

http_response_code(405);
echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
?>