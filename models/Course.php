<?php
require_once __DIR__ . '/../../config/database.php';

/**
 * Course model for retrieving course information.
 */
class Course
{
    private $conn;

    public function __construct()
    {
        $this->conn = Database::getConnection();
    }

    /**
     * Retrieve all courses.
     *
     * @return array
     */
    public function getAll(): array
    {
        $result = $this->conn->query('SELECT * FROM courses');
        return $result ? $result->fetch_all(MYSQLI_ASSOC) : [];
    }

    /**
     * Find course by ID.
     *
     * @param int $courseId
     * @return array|null
     */
    public function findById(int $courseId): ?array
    {
        $stmt = $this->conn->prepare('SELECT * FROM courses WHERE id = ?');
        if (!$stmt) {
            return null;
        }
        $stmt->bind_param('i', $courseId);
        $stmt->execute();
        $res = $stmt->get_result();
        return $res->fetch_assoc() ?: null;
    }

    /**
     * Find course schedule conflicts given a list of course IDs.
     * This function checks if any of the selected courses share the same day and time.
     *
     * @param int[] $courseIds
     * @return bool True if conflict exists, false otherwise
     */
    public function hasScheduleConflict(array $courseIds): bool
    {
        if (count($courseIds) < 2) {
            return false;
        }
        $placeholders = implode(',', array_fill(0, count($courseIds), '?'));
        $types = str_repeat('i', count($courseIds));
        $stmt = $this->conn->prepare("SELECT day_of_week, start_time, end_time, COUNT(*) as cnt
            FROM courses WHERE id IN ($placeholders)
            GROUP BY day_of_week, start_time, end_time HAVING cnt > 1");
        if (!$stmt) {
            return false;
        }
        $stmt->bind_param($types, ...$courseIds);
        $stmt->execute();
        $result = $stmt->get_result();
        return $result->num_rows > 0;
    }

    /**
     * Get all courses assigned to a specific teacher.
     *
     * @param int $teacherId
     * @return array
     */
    public function getCoursesByTeacher(int $teacherId): array
    {
        $stmt = $this->conn->prepare('SELECT * FROM courses WHERE teacher_id = ?');
        if (!$stmt) {
            return [];
        }
        $stmt->bind_param('i', $teacherId);
        $stmt->execute();
        $res = $stmt->get_result();
        return $res->fetch_all(MYSQLI_ASSOC);
    }
}