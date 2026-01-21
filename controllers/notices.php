<?php
require_once __DIR__ . '/../config/database.php';

// Start session only if needed for role detection; notices can be fetched without login
session_start();
header('Content-Type: application/json');

try {
    $database = new Database();
    $db = $database->getConnection();
    
    // Determine role for filtering; priority: query param, then logged in user role
    $roleParam = isset($_GET['role']) ? trim($_GET['role']) : null;
    $userRole = isset($_SESSION['user']) ? $_SESSION['user']['role'] : null;
    $role = $roleParam ?: $userRole;

    // Build query based on the role (if provided)
    if ($role) {
        $sql = "SELECT * FROM notices WHERE target_role = :role OR target_role = 'all' ORDER BY created_at DESC";
        $stmt = $db->prepare($sql);
        $stmt->bindParam(':role', $role);
        $stmt->execute();
    } else {
        $sql = "SELECT * FROM notices ORDER BY created_at DESC";
        $stmt = $db->prepare($sql);
        $stmt->execute();
    }
    $notices = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo json_encode(['success' => true, 'notices' => $notices]);
    exit;
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Error fetching notices']);
    exit;
}