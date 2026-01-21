<?php
require_once __DIR__ . '/../config/database.php';
// Updated model path after restructuring to MVC directories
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

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
    exit;
}

$courseId = isset($_GET['course_id']) ? (int)$_GET['course_id'] : 0;
if (!$courseId) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'course_id required']);
    exit;
}

$course = $courseModel->findById($courseId);
if (!$course || (int)$course['teacher_id'] !== (int)$teacherId) {
    http_response_code(403);
    echo json_encode(['success' => false, 'message' => 'You do not teach this course']);
    exit;
}

// date range defaults: last 90 days
$endDate = isset($_GET['end_date']) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $_GET['end_date']) ? $_GET['end_date'] : date('Y-m-d');
$startDate = isset($_GET['start_date']) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $_GET['start_date']) ? $_GET['start_date'] : date('Y-m-d', strtotime('-90 days'));
$format = isset($_GET['format']) ? strtolower($_GET['format']) : 'json';

// normalize dates
if ($startDate > $endDate) {
    $tmp = $startDate; $startDate = $endDate; $endDate = $tmp;
}

$conn = Database::getConnection();

// total classes (distinct dates with attendance records)
$stmt = $conn->prepare('SELECT COUNT(DISTINCT date) AS total_classes FROM attendance WHERE course_id = ? AND date BETWEEN ? AND ?');
$stmt->bind_param('iss', $courseId, $startDate, $endDate);
$stmt->execute();
$totalRes = $stmt->get_result()->fetch_assoc();
$totalClasses = (int)($totalRes['total_classes'] ?? 0);

// totals by status
$stmt = $conn->prepare("SELECT
    SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) AS present_count,
    SUM(CASE WHEN status = 'Absent' THEN 1 ELSE 0 END) AS absent_count,
    SUM(CASE WHEN status = 'Excused' THEN 1 ELSE 0 END) AS excused_count,
    COUNT(id) AS total_records
    FROM attendance WHERE course_id = ? AND date BETWEEN ? AND ?");
$stmt->bind_param('iss', $courseId, $startDate, $endDate);
$stmt->execute();
$totals = $stmt->get_result()->fetch_assoc();
$presentCount = (int)($totals['present_count'] ?? 0);
$absentCount = (int)($totals['absent_count'] ?? 0);
$excusedCount = (int)($totals['excused_count'] ?? 0);
$totalRecords = (int)($totals['total_records'] ?? 0);

$attendanceRate = $totalRecords > 0 ? round(($presentCount / $totalRecords) * 100, 2) : null;

// per-student breakdown
$stmt = $conn->prepare("SELECT u.id as user_id, u.first_name, u.last_name,
    SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) AS present_count,
    SUM(CASE WHEN a.status = 'Absent' THEN 1 ELSE 0 END) AS absent_count,
    SUM(CASE WHEN a.status = 'Excused' THEN 1 ELSE 0 END) AS excused_count,
    COUNT(a.id) AS total_records
    FROM attendance a
    JOIN users u ON a.user_id = u.id
    WHERE a.course_id = ? AND a.date BETWEEN ? AND ?
    GROUP BY u.id
    ORDER BY present_count DESC, u.last_name ASC");
$stmt->bind_param('iss', $courseId, $startDate, $endDate);
$stmt->execute();
$students = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);

// compute percent for each student
foreach ($students as &$s) {
    $s['present_count'] = (int)$s['present_count'];
    $s['absent_count'] = (int)$s['absent_count'];
    $s['excused_count'] = (int)$s['excused_count'];
    $s['total_records'] = (int)$s['total_records'];
    $s['attendance_percent'] = $s['total_records'] > 0 ? round(($s['present_count'] / $s['total_records']) * 100, 2) : null;
}

$response = [
    'success' => true,
    'course' => $course,
    'start_date' => $startDate,
    'end_date' => $endDate,
    'total_classes' => $totalClasses,
    'present_count' => $presentCount,
    'absent_count' => $absentCount,
    'excused_count' => $excusedCount,
    'total_records' => $totalRecords,
    'attendance_rate' => $attendanceRate,
    'students' => $students
];

if ($format === 'csv') {
    // export per-student CSV
    header('Content-Type: text/csv');
    header('Content-Disposition: attachment; filename="attendance_stats_course_' . $courseId . '_' . $startDate . '_' . $endDate . '.csv"');
    $out = fopen('php://output', 'w');
    fputcsv($out, ['user_id','first_name','last_name','present_count','absent_count','excused_count','total_records','attendance_percent']);
    foreach ($students as $row) {
        fputcsv($out, [$row['user_id'],$row['first_name'],$row['last_name'],$row['present_count'],$row['absent_count'],$row['excused_count'],$row['total_records'],$row['attendance_percent']]);
    }
    fclose($out);
    exit;
}

echo json_encode($response);
exit;
?>