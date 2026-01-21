<?php

require_once __DIR__ . '/../models/Course.php';
require_once __DIR__ . '/../models/Enrollment.php';
require_once __DIR__ . '/../models/Grade.php';

class StudentController
{
    private Course $courseModel;
    private Enrollment $enrollmentModel;
    private Grade $gradeModel;

    public function __construct()
    {
        $this->courseModel = new Course();
        $this->enrollmentModel = new Enrollment();
        $this->gradeModel = new Grade();
    }

    public function getCourses(): array
    {
        return $this->courseModel->getAll();
    }

    public function getUserCourses(int $userId): array
    {
        return $this->enrollmentModel->getUserCourses($userId);
    }

    public function registerCourses(int $userId, array $courseIds): array
    {
        return $this->enrollmentModel->registerCourses($userId, $courseIds);
    }

    public function dropCourse(int $userId, int $courseId): bool
    {
        return $this->enrollmentModel->dropCourse($userId, $courseId);
    }

    public function getGrades(int $userId, ?string $semester = null): array
    {
        if (!empty($semester)) {
            return $this->gradeModel->getUserGradesBySemester($userId, $semester);
        }

        return $this->gradeModel->getUserGrades($userId);
    }

    public function getGpa(int $userId, ?string $semester = null): float
    {
        if (!empty($semester)) {
            return (float) $this->gradeModel->calculateGpaBySemester($userId, $semester);
        }

        return (float) $this->gradeModel->calculateGpa($userId);
    }

    public function getSemesters(int $userId): array
    {
        return $this->gradeModel->getSemestersForUser($userId);
    }
}
