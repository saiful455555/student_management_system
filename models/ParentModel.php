<?php
require_once __DIR__ . '/../../config/database.php';

/**
 * ParentModel handles CRUD operations for parent accounts. Parents are linked
 * to students via student_id and contain contact information. This model is
 * primarily used by administrators to manage parent details and, optionally,
 * send notifications.
 */
class ParentModel
{
    private $conn;
    public function __construct()
    {
        $this->conn = Database::getConnection();
    }

    /**
     * Create a new parent record.
     *
     * @param int $studentId
     * @param string $name
     * @param string $email
     * @param string $phone
     * @return bool
     */
    public function createParent(int $studentId, string $name, string $email, string $phone = ''): bool
    {
        $stmt = $this->conn->prepare('INSERT INTO parents (student_id, name, email, phone) VALUES (?, ?, ?, ?)');
        if (!$stmt) {
            return false;
        }
        $stmt->bind_param('isss', $studentId, $name, $email, $phone);
        return $stmt->execute();
    }

    /**
     * Retrieve all parent records, optionally filtering by student.
     *
     * @param int|null $studentId
     * @return array
     */
    public function getParents(int $studentId = null): array
    {
        if ($studentId) {
            $stmt = $this->conn->prepare('SELECT p.id, p.student_id, p.name, p.email, p.phone, u.first_name, u.last_name
                                           FROM parents p
                                           JOIN users u ON p.student_id = u.id
                                           WHERE p.student_id = ?');
            if (!$stmt) return [];
            $stmt->bind_param('i', $studentId);
            $stmt->execute();
            $res = $stmt->get_result();
            return $res->fetch_all(MYSQLI_ASSOC);
        } else {
            $query = "SELECT p.id, p.student_id, p.name, p.email, p.phone, u.first_name, u.last_name
                      FROM parents p
                      JOIN users u ON p.student_id = u.id";
            $res = $this->conn->query($query);
            return $res ? $res->fetch_all(MYSQLI_ASSOC) : [];
        }
    }

    /**
     * Update parent details.
     *
     * @param int $parentId
     * @param array $data
     * @return bool
     */
    public function updateParent(int $parentId, array $data): bool
    {
        $fields = [];
        $values = [];
        if (isset($data['name'])) { $fields[] = 'name = ?'; $values[] = $data['name']; }
        if (isset($data['email'])) { $fields[] = 'email = ?'; $values[] = $data['email']; }
        if (isset($data['phone'])) { $fields[] = 'phone = ?'; $values[] = $data['phone']; }
        if (isset($data['student_id'])) { $fields[] = 'student_id = ?'; $values[] = $data['student_id']; }
        if (!$fields) return false;
        $sql = 'UPDATE parents SET ' . implode(', ', $fields) . ' WHERE id = ?';
        $stmt = $this->conn->prepare($sql);
        if (!$stmt) return false;
        $types = str_repeat('s', count($values)) . 'i';
        $values[] = $parentId;
        $stmt->bind_param($types, ...$values);
        return $stmt->execute();
    }

    /**
     * Delete a parent record.
     *
     * @param int $parentId
     * @return bool
     */
    public function deleteParent(int $parentId): bool
    {
        $stmt = $this->conn->prepare('DELETE FROM parents WHERE id = ?');
        if (!$stmt) {
            return false;
        }
        $stmt->bind_param('i', $parentId);
        return $stmt->execute();
    }
}