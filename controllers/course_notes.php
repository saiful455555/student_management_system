<?php
require_once __DIR__ . '/../config/database.php';
// Updated model path after restructuring to MVC directories
require_once __DIR__ . '/../models/User.php';

// API endpoint to retrieve course notes for a user.
session_start();
header('Content-Type: application/json');

// Ensure a logged in user
if (!isset($_SESSION['user'])) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

try {
    $database = new Database();
    $db = $database->getConnection();
    
    $userId = $_SESSION['user']['id'];
    $role = $_SESSION['user']['role'];

    // Build query based on user role
    if ($role === 'teacher') {
        // Teachers see notes for courses they teach
        $sql = "SELECT cn.* FROM course_notes cn JOIN courses c ON cn.course_id = c.id WHERE c.teacher_id = :teacherId ORDER BY cn.uploaded_at DESC";
        $stmt = $db->prepare($sql);
        $stmt->bindParam(':teacherId', $userId, PDO::PARAM_INT);
        $stmt->execute();
    } elseif ($role === 'student') {
        // Students see notes for courses they are enrolled in
        $sql = "SELECT cn.* FROM course_notes cn JOIN enrollments e ON cn.course_id = e.course_id WHERE e.user_id = :studentId ORDER BY cn.uploaded_at DESC";
        $stmt = $db->prepare($sql);
        $stmt->bindParam(':studentId', $userId, PDO::PARAM_INT);
        $stmt->execute();
    } else {
        // Admins or other roles see all notes
        $sql = "SELECT * FROM course_notes ORDER BY uploaded_at DESC";
        $stmt = $db->prepare($sql);
        $stmt->execute();
    }
    
    $notes = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo json_encode(['success' => true, 'notes' => $notes]);
    exit;
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Error fetching notes']);
    exit;
}