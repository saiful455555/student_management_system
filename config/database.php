<?php
/**
 * Database connection helper using MySQLi.
 *
 * This class encapsulates the logic for creating a database connection.
 * Replace the host, username, password and database name constants with
 * values appropriate for your local environment. If running under XAMPP
 * the default user is typically 'root' with a blank password.
 */
class Database
{
    private const DB_HOST = 'localhost';
    private const DB_USER = 'root';
    private const DB_PASS = '';
    private const DB_NAME = 'student_management';

    /**
     * Create and return a new mysqli connection.
     *
     * @return mysqli
     */
    public static function getConnection(): mysqli
    {
        $conn = new mysqli(self::DB_HOST, self::DB_USER, self::DB_PASS, self::DB_NAME);
        if ($conn->connect_error) {
            die('Database connection failed: ' . $conn->connect_error);
        }
        // Set character set to UTF-8 for proper encoding
        $conn->set_charset('utf8mb4');
        return $conn;
    }
}