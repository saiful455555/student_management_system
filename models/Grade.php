<?php
require_once __DIR__ . '/../../config/database.php';

/**
 * Grade model manages course grades and feedback.
 */
class Grade
{
    private $conn;

    public function __construct()
    {
        $this->conn = Database::getConnection();
    }

    /**
     * Get grade details for a user across all enrolled courses.
     *
     * @param int $userId
     * @return array
     */
    public function getUserGrades(int $userId): array
    {
        $query = "SELECT c.id as course_id, c.name as course_name, g.grade, g.feedback, c.semester
                  FROM grades g
                  JOIN courses c ON g.course_id = c.id
                  WHERE g.user_id = ?";
        $stmt = $this->conn->prepare($query);
        if (!$stmt) {
            return [];
        }
        $stmt->bind_param('i', $userId);
        $stmt->execute();
        $res = $stmt->get_result();
        return $res->fetch_all(MYSQLI_ASSOC);
    }

    /**
     * Calculate GPA for a user based on grades and credits.
     *
     * @param int $userId
     * @return float
     */
    public function calculateGpa(int $userId): float
    {
        $query = "SELECT g.grade, c.credits
                  FROM grades g
                  JOIN courses c ON g.course_id = c.id
                  WHERE g.user_id = ?";
        $stmt = $this->conn->prepare($query);
        if (!$stmt) {
            return 0.0;
        }
        $stmt->bind_param('i', $userId);
        $stmt->execute();
        $res = $stmt->get_result();
        $totalCredits = 0;
        $weightedSum = 0;
        while ($row = $res->fetch_assoc()) {
            $totalCredits += $row['credits'];
            $weightedSum += $row['grade'] * $row['credits'];
        }
        return $totalCredits > 0 ? round($weightedSum / $totalCredits, 2) : 0.0;
    }

    /**
     * Get grade details for a user filtered by semester. Returns empty array if no
     * grades are found for the specified semester.
     *
     * @param int $userId
     * @param string $semester
     * @return array
     */
    public function getUserGradesBySemester(int $userId, string $semester): array
    {
        $query = "SELECT c.id as course_id, c.name as course_name, g.grade, g.feedback, c.semester
                  FROM grades g
                  JOIN courses c ON g.course_id = c.id
                  WHERE g.user_id = ? AND c.semester = ?";
        $stmt = $this->conn->prepare($query);
        if (!$stmt) {
            return [];
        }
        $stmt->bind_param('is', $userId, $semester);
        $stmt->execute();
        $res = $stmt->get_result();
        return $res->fetch_all(MYSQLI_ASSOC);
    }

    /**
     * Calculate GPA for a user for a specific semester.
     *
     * @param int $userId
     * @param string $semester
     * @return float
     */
    public function calculateGpaBySemester(int $userId, string $semester): float
    {
        $query = "SELECT g.grade, c.credits
                  FROM grades g
                  JOIN courses c ON g.course_id = c.id
                  WHERE g.user_id = ? AND c.semester = ?";
        $stmt = $this->conn->prepare($query);
        if (!$stmt) {
            return 0.0;
        }
        $stmt->bind_param('is', $userId, $semester);
        $stmt->execute();
        $res = $stmt->get_result();
        $totalCredits = 0;
        $weightedSum = 0;
        while ($row = $res->fetch_assoc()) {
            $totalCredits += $row['credits'];
            $weightedSum += $row['grade'] * $row['credits'];
        }
        return $totalCredits > 0 ? round($weightedSum / $totalCredits, 2) : 0.0;
    }

    /**
     * Retrieve unique semesters in which the user has recorded grades. Used
     * for building a semester filter on the front end. Returns an array of
     * semesters sorted alphabetically.
     *
     * @param int $userId
     * @return array
     */
    public function getSemestersForUser(int $userId): array
    {
        $query = "SELECT DISTINCT c.semester
                  FROM grades g
                  JOIN courses c ON g.course_id = c.id
                  WHERE g.user_id = ?
                  ORDER BY c.semester";
        $stmt = $this->conn->prepare($query);
        if (!$stmt) {
            return [];
        }
        $stmt->bind_param('i', $userId);
        $stmt->execute();
        $res = $stmt->get_result();
        $semesters = [];
        while ($row = $res->fetch_assoc()) {
            $semesters[] = $row['semester'];
        }
        return $semesters;
    }

    /**
     * Retrieve all grades for a specific course along with student information.
     *
     * @param int $courseId
     * @return array
     */
    public function getCourseGrades(int $courseId): array
    {
        $query = "SELECT u.id AS user_id, u.first_name, u.last_name, g.grade, g.feedback
                  FROM enrollments e
                  JOIN users u ON e.user_id = u.id
                  LEFT JOIN grades g ON g.user_id = u.id AND g.course_id = e.course_id
                  WHERE e.course_id = ? AND e.status = 'approved'";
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
     * Insert or update a grade for a student in a course. If an existing grade
     * record exists it will be updated, otherwise a new record will be created.
     *
     * @param int $userId
     * @param int $courseId
     * @param float $grade
     * @param string $feedback
     * @return bool
     */
    public function saveGrade(int $userId, int $courseId, float $grade, string $feedback = ''): bool
    {
        // Check if grade exists
        $check = $this->conn->prepare('SELECT id FROM grades WHERE user_id = ? AND course_id = ?');
        if (!$check) {
            return false;
        }
        $check->bind_param('ii', $userId, $courseId);
        $check->execute();
        $res = $check->get_result();
        if ($row = $res->fetch_assoc()) {
            // Update grade
            $update = $this->conn->prepare('UPDATE grades SET grade = ?, feedback = ? WHERE id = ?');
            if (!$update) {
                return false;
            }
            $update->bind_param('dsi', $grade, $feedback, $row['id']);
            return $update->execute();
        } else {
            // Insert grade
            $insert = $this->conn->prepare('INSERT INTO grades (user_id, course_id, grade, feedback) VALUES (?, ?, ?, ?)');
            if (!$insert) {
                return false;
            }
            $insert->bind_param('iids', $userId, $courseId, $grade, $feedback);
            return $insert->execute();
        }
    }

    /**
     * Calculate average grade for a course.
     *
     * @param int $courseId
     * @return float
     */
    public function calculateCourseAverage(int $courseId): float
    {
        $stmt = $this->conn->prepare('SELECT AVG(grade) AS avg_grade FROM grades WHERE course_id = ?');
        if (!$stmt) {
            return 0.0;
        }
        $stmt->bind_param('i', $courseId);
        $stmt->execute();
        $res = $stmt->get_result()->fetch_assoc();
        return isset($res['avg_grade']) ? round((float)$res['avg_grade'], 2) : 0.0;
    }
}