<?php
require_once __DIR__ . '/../../config/database.php';

/**
 * Document model manages uploaded documents for assignments or other submissions.
 */
class Document
{
    private $conn;

    public function __construct()
    {
        $this->conn = Database::getConnection();
    }

    /**
     * Save a new document entry for a user.
     *
     * @param int $userId
     * @param string $filename Original filename
     * @param string $path File path on server
     * @param string $description Optional description
     * @return bool
     */
    public function saveDocument(int $userId, string $filename, string $path, string $description = ''): bool
    {
        $stmt = $this->conn->prepare('INSERT INTO documents (user_id, filename, path, description, upload_date) VALUES (?, ?, ?, ?, NOW())');
        if (!$stmt) {
            return false;
        }
        $stmt->bind_param('isss', $userId, $filename, $path, $description);
        return $stmt->execute();
    }

    /**
     * Get documents uploaded by a user.
     *
     * @param int $userId
     * @return array
     */
    public function getUserDocuments(int $userId): array
    {
        $stmt = $this->conn->prepare('SELECT id, filename, path, description, upload_date FROM documents WHERE user_id = ? ORDER BY upload_date DESC');
        if (!$stmt) {
            return [];
        }
        $stmt->bind_param('i', $userId);
        $stmt->execute();
        $res = $stmt->get_result();
        return $res->fetch_all(MYSQLI_ASSOC);
    }

    /**
     * Get documents submitted by students for courses taught by a specific teacher.
     * Joins enrollments and courses to ensure the teacher relationship.
     *
     * @param int $teacherId
     * @return array
     */
    public function getDocumentsForTeacher(int $teacherId): array
    {
        $query = "SELECT d.id, d.filename, d.path, d.description, d.upload_date, d.reviewed, d.review_comment,
                         u.id as user_id, u.first_name, u.last_name, c.id as course_id, c.name as course_name
                  FROM documents d
                  JOIN users u ON d.user_id = u.id
                  JOIN enrollments e ON e.user_id = u.id
                  JOIN courses c ON e.course_id = c.id
                  WHERE c.teacher_id = ?
                  GROUP BY d.id";
        $stmt = $this->conn->prepare($query);
        if (!$stmt) {
            return [];
        }
        $stmt->bind_param('i', $teacherId);
        $stmt->execute();
        $res = $stmt->get_result();
        return $res->fetch_all(MYSQLI_ASSOC);
    }

    /**
     * Review a submitted document by marking it as reviewed and adding a comment.
     *
     * @param int $docId
     * @param string $comment
     * @return bool
     */
    public function reviewDocument(int $docId, string $comment): bool
    {
        $stmt = $this->conn->prepare('UPDATE documents SET reviewed = 1, review_comment = ? WHERE id = ?');
        if (!$stmt) {
            return false;
        }
        $stmt->bind_param('si', $comment, $docId);
        return $stmt->execute();
    }
}