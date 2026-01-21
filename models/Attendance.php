<?php
require_once __DIR__ . '/../../config/database.php';

/**
 * Attendance model manages attendance records for courses.
 */
class Attendance
{
    private $conn;

    public function __construct()
    {
        $this->conn = Database::getConnection();
    }

    /**
     * Get attendance records for a user.
     *
     * @param int $userId
     * @return array
     */
    public function getUserAttendance(int $userId): array
    {
        $query = "SELECT a.id, c.name as course_name, a.date, a.status, a.excuse
                  FROM attendance a
                  JOIN courses c ON a.course_id = c.id
                  WHERE a.user_id = ? 
                  ORDER BY a.date DESC";
        
        $stmt = $this->conn->prepare($query);
        if (!$stmt) return [];

        $stmt->bind_param('i', $userId);
        $stmt->execute();
        $result = $stmt->get_result();
        return $result->fetch_all(MYSQLI_ASSOC);
    }

    /**
     * Submit absence excuse for a specific attendance record.
     *
     * @param int $attendanceId
     * @param string $excuse
     * @return bool
     */
    public function submitExcuse(int $attendanceId, string $excuse): bool
    {
        $stmt = $this->conn->prepare('UPDATE attendance SET excuse = ?, status = "Excused" WHERE id = ?');
        if (!$stmt) return false;

        $stmt->bind_param('si', $excuse, $attendanceId);
        return $stmt->execute();
    }

    /**
     * Get attendance for a specific course on a given date.
     *
     * @param int $courseId
     * @param string $date in Y-m-d format
     * @return array
     */
    public function getCourseAttendance(int $courseId, string $date): array
    {
        $query = "SELECT a.id as attendance_id, u.id as user_id, u.first_name, u.last_name, a.status, a.excuse
                  FROM attendance a
                  JOIN users u ON a.user_id = u.id
                  WHERE a.course_id = ? AND a.date = ?";
        
        $stmt = $this->conn->prepare($query);
        if (!$stmt) return [];

        $stmt->bind_param('is', $courseId, $date);
        $stmt->execute();
        $result = $stmt->get_result();
        $records = $result->fetch_all(MYSQLI_ASSOC);

        if (!$records) {
            $enrolledQuery = "SELECT u.id as user_id, u.first_name, u.last_name
                              FROM enrollments e
                              JOIN users u ON e.user_id = u.id
                              WHERE e.course_id = ? AND e.status = 'approved'";
            
            $enrolledStmt = $this->conn->prepare($enrolledQuery);
            if (!$enrolledStmt) return [];

            $enrolledStmt->bind_param('i', $courseId);
            $enrolledStmt->execute();
            $enrolledRes = $enrolledStmt->get_result();
            
            $students = [];
            while ($row = $enrolledRes->fetch_assoc()) {
                $students[] = [
                    'attendance_id' => null,
                    'user_id' => $row['user_id'],
                    'first_name' => $row['first_name'],
                    'last_name' => $row['last_name'],
                    'status' => 'Not Recorded',
                    'excuse' => ''
                ];
            }
            return $students;
        }
        return $records;
    }

    /**
     * Records or updates attendance for a list of students.
     * * @param int $courseId
     * @param string $date in Y-m-d format
     * @param array $records associative array [userId => ['status' => string, 'excuse' => string]]
     * @return bool
     */
    public function recordAttendance(int $courseId, string $date, array $records): bool
    {
        $success = true;
        foreach ($records as $userId => $info) {
            $status = $info['status'] ?? 'Absent';
            $excuse = $info['excuse'] ?? '';

            // Check if record exists
            $check = $this->conn->prepare('SELECT id FROM attendance WHERE user_id = ? AND course_id = ? AND date = ?');
            if (!$check) {
                $success = false;
                continue;
            }
            $check->bind_param('iis', $userId, $courseId, $date);
            $check->execute();
            $res = $check->get_result();

            if ($row = $res->fetch_assoc()) {
                // Update existing record
                $upd = $this->conn->prepare('UPDATE attendance SET status = ?, excuse = ? WHERE id = ?');
                if ($upd) {
                    $upd->bind_param('ssi', $status, $excuse, $row['id']);
                    if (!$upd->execute()) $success = false;
                } else {
                    $success = false;
                }
            } else {
                // Insert new record
                $ins = $this->conn->prepare('INSERT INTO attendance (user_id, course_id, date, status, excuse) VALUES (?, ?, ?, ?, ?)');
                if ($ins) {
                    $ins->bind_param('iisss', $userId, $courseId, $date, $status, $excuse);
                    if (!$ins->execute()) $success = false;
                } else {
                    $success = false;
                }
            }
        }
        return $success;
    }

    /**
     * Generate attendance summary for a course.
     *
     * @param int $courseId
     * @return array
     */
    public function getAttendanceSummary(int $courseId): array
    {
        $query = "SELECT u.id as user_id, u.first_name, u.last_name,
                         SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) AS present_count,
                         SUM(CASE WHEN a.status = 'Absent' THEN 1 ELSE 0 END) AS absent_count,
                         SUM(CASE WHEN a.status = 'Excused' THEN 1 ELSE 0 END) AS excused_count,
                         COUNT(a.id) AS total_classes
                  FROM enrollments e
                  JOIN users u ON e.user_id = u.id
                  LEFT JOIN attendance a ON a.user_id = u.id AND a.course_id = e.course_id
                  WHERE e.course_id = ? AND e.status = 'approved'
                  GROUP BY u.id";
        
        $stmt = $this->conn->prepare($query);
        if (!$stmt) return [];

        $stmt->bind_param('i', $courseId);
        $stmt->execute();
        $res = $stmt->get_result();
        return $res->fetch_all(MYSQLI_ASSOC);
    }
}