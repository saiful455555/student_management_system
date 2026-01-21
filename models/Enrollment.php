<?php
require_once __DIR__ . '/../../config/database.php';

/**
 * Enrollment model manages course registrations.
 */
class Enrollment
{
    private $conn;

    public function __construct()
    {
        $this->conn = Database::getConnection();
    }

    /**
     * Register a user into multiple courses. If a conflict exists, registration is aborted.
     *
     * @param int $userId
     * @param int[] $courseIds
     * @return array [success => bool, message => string]
     */
    public function registerCourses(int $userId, array $courseIds): array
    {
        // Use Course model to detect schedule conflict
        require_once __DIR__ . '/Course.php';
        $courseModel = new Course();
        if ($courseModel->hasScheduleConflict($courseIds)) {
            return ['success' => false, 'message' => 'Schedule conflict detected'];
        }
        // Insert enrollments
        $stmt = $this->conn->prepare('INSERT INTO enrollments (user_id, course_id) VALUES (?, ?)');
        if (!$stmt) {
            return ['success' => false, 'message' => 'Database error'];
        }
        foreach ($courseIds as $courseId) {
            // Check if already enrolled
            $exists = $this->conn->prepare('SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?');
            $exists->bind_param('ii', $userId, $courseId);
            $exists->execute();
            $existsRes = $exists->get_result();
            if ($existsRes->num_rows > 0) {
                continue; // skip existing enrollment
            }
            $stmt->bind_param('ii', $userId, $courseId);
            $stmt->execute();
        }
        return ['success' => true, 'message' => 'Courses registered successfully'];
    }

    /**
     * Drop a course enrollment for a user.
     *
     * Allows a student to remove themselves from an enrolled course. If the enrollment
     * record does not exist this method returns true to indicate the student is
     * effectively no longer enrolled.
     *
     * @param int $userId  The ID of the user dropping the course.
     * @param int $courseId The ID of the course being dropped.
     * @return bool True on success, false on database error.
     */
    public function dropCourse(int $userId, int $courseId): bool
    {
        $stmt = $this->conn->prepare('DELETE FROM enrollments WHERE user_id = ? AND course_id = ?');
        if (!$stmt) {
            return false;
        }
        $stmt->bind_param('ii', $userId, $courseId);
        return $stmt->execute();
    }

    /**
     * Get courses a user is registered in with course details.
     *
     * @param int $userId
     * @return array
     */
    public function getUserCourses(int $userId): array
    {
        $query = "SELECT c.* FROM courses c
            JOIN enrollments e ON c.id = e.course_id WHERE e.user_id = ?";
        $stmt = $this->conn->prepare($query);
        if (!$stmt) {
            return [];
        }
        $stmt->bind_param('i', $userId);
        $stmt->execute();
        $result = $stmt->get_result();
        return $result->fetch_all(MYSQLI_ASSOC);
    }

    /**
     * Retrieve all enrollments for a course with user information.
     *
     * @param int $courseId
     * @return array
     */
    public function getEnrollmentsByCourse(int $courseId): array
    {
        $query = "SELECT e.id as enrollment_id, u.id as user_id, u.first_name, u.last_name, e.status
                  FROM enrollments e
                  JOIN users u ON e.user_id = u.id
                  WHERE e.course_id = ?";
        $stmt = $this->conn->prepare($query);
        if (!$stmt) {
            return [];
        }
        $stmt->bind_param('i', $courseId);
        $stmt->execute();
        $res = $stmt->get_result();
        return $res->fetch_all(MYSQLI_ASSOC);
    }

    /**
     * Retrieve all pending enrollments for admin approval.
     *
     * @return array
     */
    public function getPendingEnrollments(): array
    {
        $query = "SELECT e.id as enrollment_id, u.id as user_id, u.first_name, u.last_name,
                         c.id as course_id, c.name as course_name
                  FROM enrollments e
                  JOIN users u ON e.user_id = u.id
                  JOIN courses c ON e.course_id = c.id
                  WHERE e.status = 'pending'";
        $result = $this->conn->query($query);
        return $result ? $result->fetch_all(MYSQLI_ASSOC) : [];
    }

    /**
     * Update enrollment status (approve or reject).
     *
     * @param int $enrollmentId
     * @param string $status 'approved' or 'rejected'
     * @return bool
     */
    public function updateEnrollmentStatus(int $enrollmentId, string $status): bool
    {
        if (!in_array($status, ['approved','rejected'])) {
            return false;
        }
        $stmt = $this->conn->prepare('UPDATE enrollments SET status = ? WHERE id = ?');
        if (!$stmt) {
            return false;
        }
        $stmt->bind_param('si', $status, $enrollmentId);
        return $stmt->execute();
    }
}