<?php
require_once __DIR__ . '/../../config/database.php';

/**
 * Payment model manages fee payments and balances.
 */
class Payment
{
    private $conn;
    public function __construct()
    {
        $this->conn = Database::getConnection();
    }

    /**
     * Get payment history for a user.
     *
     * @param int $userId
     * @return array
     */
    public function getPayments(int $userId): array
    {
        $stmt = $this->conn->prepare('SELECT id, amount, date, method, status FROM payments WHERE user_id = ? ORDER BY date DESC');
        if (!$stmt) {
            return [];
        }
        $stmt->bind_param('i', $userId);
        $stmt->execute();
        $res = $stmt->get_result();
        return $res->fetch_all(MYSQLI_ASSOC);
    }

    /**
     * Calculate outstanding balance for a user.
     *
     * @param int $userId
     * @return float
     */
    public function getOutstandingBalance(int $userId): float
    {
        // The total fee for all enrolled courses minus paid amounts
        $query = "SELECT SUM(c.fee) AS total_fee
                  FROM courses c
                  JOIN enrollments e ON c.id = e.course_id
                  WHERE e.user_id = ?";
        $stmt = $this->conn->prepare($query);
        if (!$stmt) {
            return 0.0;
        }
        $stmt->bind_param('i', $userId);
        $stmt->execute();
        $res = $stmt->get_result()->fetch_assoc();
        $totalFee = $res['total_fee'] ?? 0.0;
        // Sum of payments done
        $pstmt = $this->conn->prepare('SELECT SUM(amount) AS paid FROM payments WHERE user_id = ? AND status = "Paid"');
        $pstmt->bind_param('i', $userId);
        $pstmt->execute();
        $paidRes = $pstmt->get_result()->fetch_assoc();
        $paid = $paidRes['paid'] ?? 0.0;
        $balance = $totalFee - $paid;
        return $balance < 0 ? 0.0 : $balance;
    }

    /**
     * Retrieve all payment records across all users. Useful for admin.
     *
     * @return array
     */
    public function getAllPayments(): array
    {
        $query = "SELECT p.id, u.id as user_id, u.first_name, u.last_name, p.amount, p.date, p.method, p.status
                  FROM payments p
                  JOIN users u ON p.user_id = u.id
                  ORDER BY p.date DESC";
        $res = $this->conn->query($query);
        return $res ? $res->fetch_all(MYSQLI_ASSOC) : [];
    }

    /**
     * Generate payment summary for each student including outstanding balance.
     * Returns an array with user_id, name, total_paid, outstanding_balance.
     *
     * @return array
     */
    public function getPaymentSummary(): array
    {
        // First, get list of students
        $usersRes = $this->conn->query("SELECT id, first_name, last_name FROM users WHERE role = 'student'");
        if (!$usersRes) {
            return [];
        }
        $students = $usersRes->fetch_all(MYSQLI_ASSOC);
        $summary = [];
        foreach ($students as $stu) {
            $paidStmt = $this->conn->prepare('SELECT SUM(amount) AS total_paid FROM payments WHERE user_id = ? AND status = "Paid"');
            if (!$paidStmt) {
                continue;
            }
            $paidStmt->bind_param('i', $stu['id']);
            $paidStmt->execute();
            $paidRes = $paidStmt->get_result()->fetch_assoc();
            $totalPaid = $paidRes['total_paid'] ?? 0.0;
            $balance = $this->getOutstandingBalance($stu['id']);
            $summary[] = [
                'user_id' => $stu['id'],
                'first_name' => $stu['first_name'],
                'last_name' => $stu['last_name'],
                'total_paid' => (float)$totalPaid,
                'outstanding_balance' => $balance
            ];
        }
        return $summary;
    }
}