-- SQL schema for Student Management System

CREATE DATABASE IF NOT EXISTS student_management;
USE student_management;

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  first_name VARCHAR(50) NOT NULL,
  last_name VARCHAR(50) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  age INT NOT NULL,
  blood_group VARCHAR(5) NOT NULL,
  department VARCHAR(50) NOT NULL,
  address VARCHAR(255) NOT NULL,
  password VARCHAR(255) NOT NULL,
  -- role of the user: student, teacher, admin
  role ENUM('student','teacher','admin') NOT NULL DEFAULT 'student'
);

-- Courses table
CREATE TABLE IF NOT EXISTS courses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL,
  name VARCHAR(100) NOT NULL,
  credits INT NOT NULL,
  day_of_week VARCHAR(10) NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  room VARCHAR(20) DEFAULT NULL,
  fee DECIMAL(10,2) DEFAULT 0.00,
  -- semester offering for the course (e.g., 'Fall 2024', 'Spring 2025')
  semester VARCHAR(50) NOT NULL DEFAULT 'Fall 2024',
  -- teacher assigned to this course
  teacher_id INT DEFAULT NULL,
  FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Enrollments table
CREATE TABLE IF NOT EXISTS enrollments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  course_id INT NOT NULL,
  -- enrollment status for admin approval
  status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  CONSTRAINT fk_en_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_en_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
);

-- Attendance table
CREATE TABLE IF NOT EXISTS attendance (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  course_id INT NOT NULL,
  date DATE NOT NULL,
  status ENUM('Present','Absent','Excused') NOT NULL DEFAULT 'Absent',
  excuse TEXT,
  CONSTRAINT fk_att_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_att_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
);

-- Grades table
CREATE TABLE IF NOT EXISTS grades (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  course_id INT NOT NULL,
  grade DECIMAL(5,2) NOT NULL,
  feedback TEXT,
  CONSTRAINT fk_grade_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_grade_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
);

-- Payments table
CREATE TABLE IF NOT EXISTS payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  date DATETIME NOT NULL,
  method VARCHAR(50) NOT NULL,
  status VARCHAR(20) NOT NULL,
  CONSTRAINT fk_payment_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Documents table
CREATE TABLE IF NOT EXISTS documents (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  filename VARCHAR(255) NOT NULL,
  path VARCHAR(255) NOT NULL,
  description TEXT,
  upload_date DATETIME NOT NULL,
  -- teacher review status and comment
  reviewed TINYINT(1) NOT NULL DEFAULT 0,
  review_comment TEXT,
  CONSTRAINT fk_document_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Parents table for parent portal
CREATE TABLE IF NOT EXISTS parents (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL,
  phone VARCHAR(20),
  CONSTRAINT fk_parents_student FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Notices table for announcements and notices to students, teachers, or admins
CREATE TABLE IF NOT EXISTS notices (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(100) NOT NULL,
  description TEXT,
  created_at DATETIME NOT NULL,
  -- target role for the notice: student, teacher, admin, or all
  target_role ENUM('student','teacher','admin','all') NOT NULL DEFAULT 'all'
);

-- Course notes table for sharing lecture notes or materials with students
CREATE TABLE IF NOT EXISTS course_notes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  course_id INT NOT NULL,
  title VARCHAR(100) NOT NULL,
  content TEXT NOT NULL,
  uploaded_at DATETIME NOT NULL,
  CONSTRAINT fk_course_notes_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Demo data for testing and demonstration purposes
-- ---------------------------------------------------------------------------

-- Insert sample users (students, teachers, and admin)
INSERT INTO users (first_name, last_name, email, age, blood_group, department, address, password, role) VALUES
  ('John', 'Doe', 'john@example.com', 20, 'O+', 'CSE', 'Dhaka', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa4drIl8Q/8jm6Yc/EH9vq24Oe', 'student'),
  ('Jane', 'Smith', 'jane@example.com', 22, 'A+', 'BBA', 'Dhaka', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa4drIl8Q/8jm6Yc/EH9vq24Oe', 'student'),
  ('Michael', 'Brown', 'michael@example.com', 21, 'B+', 'EEE', 'Dhaka', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa4drIl8Q/8jm6Yc/EH9vq24Oe', 'student'),
  ('Emily', 'Johnson', 'emily@example.com', 23, 'AB-', 'ENGLISH', 'Dhaka', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa4drIl8Q/8jm6Yc/EH9vq24Oe', 'student'),
  ('David', 'Lee', 'david@example.com', 20, 'O-', 'DATA SCIENCE', 'Dhaka', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa4drIl8Q/8jm6Yc/EH9vq24Oe', 'student'),
  ('Alice', 'Teacher', 'alice@aiub.edu', 35, 'B-', 'CSE', 'Dhaka', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa4drIl8Q/8jm6Yc/EH9vq24Oe', 'teacher'),
  ('Bob', 'Teacher', 'bob@aiub.edu', 40, 'A-', 'BBA', 'Dhaka', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa4drIl8Q/8jm6Yc/EH9vq24Oe', 'teacher'),
  ('Admin', 'User', 'admin@aiub.edu', 45, 'AB+', 'Administration', 'Dhaka', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa4drIl8Q/8jm6Yc/EH9vq24Oe', 'admin');

-- Insert sample courses (assign to teachers where applicable)
INSERT INTO courses (code, name, credits, day_of_week, start_time, end_time, room, semester, teacher_id) VALUES
  ('CSC101', 'Programming', 3, 'Monday', '09:00', '10:30', 'Room 101', 'Fall 2024', 6),
  ('MAT201', 'Calculus', 3, 'Tuesday', '11:00', '12:30', 'Room 102', 'Fall 2024', 6),
  ('ENG101', 'English', 3, 'Wednesday', '14:00', '15:30', 'Room 103', 'Fall 2024', 7),
  ('PHY101', 'Physics', 3, 'Thursday', '10:00', '11:30', 'Room 104', 'Fall 2024', 7),
  ('ALGO', 'Algorithms', 3, 'Sunday', '10:00', '14:30', 'Room 105', 'Fall 2024', NULL);

-- Insert sample enrollments (students enrolled in courses)
INSERT INTO enrollments (user_id, course_id, status) VALUES
  (1, 1, 'approved'),
  (1, 2, 'approved'),
  (2, 1, 'approved'),
  (2, 3, 'approved'),
  (3, 4, 'approved'),
  (4, 5, 'approved');

-- Insert sample attendance records
INSERT INTO attendance (user_id, course_id, date, status) VALUES
  (1, 1, '2024-09-01', 'Present'),
  (1, 2, '2024-09-02', 'Absent'),
  (2, 1, '2024-09-01', 'Present'),
  (2, 3, '2024-09-03', 'Present'),
  (3, 4, '2024-09-04', 'Absent');

-- Insert sample grades for students
INSERT INTO grades (user_id, course_id, grade, feedback) VALUES
  (1, 1, 85, 'Good performance'),
  (1, 2, 78, 'Needs improvement'),
  (2, 1, 92, 'Excellent'),
  (2, 3, 88, 'Very good'),
  (3, 4, 70, 'Satisfactory'),
  (4, 5, 80, 'Good');

-- Insert sample payment records
INSERT INTO payments (user_id, amount, date, method, status) VALUES
  (1, 5000.00, '2024-08-25 10:00:00', 'Cash', 'Paid'),
  (2, 5500.00, '2024-08-26 11:00:00', 'Card', 'Paid'),
  (3, 4800.00, '2024-08-27 12:00:00', 'Card', 'Pending');

-- Insert sample document uploads
INSERT INTO documents (user_id, filename, path, description, upload_date, reviewed, review_comment) VALUES
  (1, 'assignment1.pdf', '/uploads/assignment1.pdf', 'Assignment 1 submission', '2024-09-10 09:00:00', 0, NULL),
  (2, 'assignment2.pdf', '/uploads/assignment2.pdf', 'Assignment 2 submission', '2024-09-11 10:00:00', 0, NULL);

-- Insert sample parent records for parent portal
INSERT INTO parents (student_id, name, email, phone) VALUES
  (1, 'Parent One', 'parent1@example.com', '1234567890'),
  (2, 'Parent Two', 'parent2@example.com', '2345678901');

-- Insert sample notices for demonstration
INSERT INTO notices (title, description, created_at, target_role) VALUES
  ('Semester Orientation', 'Welcome to the new semester! Orientation will be held on September 15.', '2024-08-20 09:00:00', 'student'),
  ('Faculty Meeting', 'Monthly faculty meeting will take place on September 10 at 3:00 PM in Room 200.', '2024-08-25 10:30:00', 'teacher'),
  ('System Maintenance', 'The SIMS platform will undergo maintenance on September 30. Some features may be unavailable.', '2024-09-01 08:00:00', 'all');

-- Insert sample course notes for demonstration
INSERT INTO course_notes (course_id, title, content, uploaded_at) VALUES
  (1, 'Lecture 1 Notes', 'Introduction to Programming concepts including variables, loops and functions.', '2024-09-05 14:00:00'),
  (2, 'Calculus Chapter 1', 'Differentiation fundamentals and limits.', '2024-09-06 15:00:00'),
  (3, 'English Essay Guidelines', 'Guidelines for writing essays and referencing.', '2024-09-07 16:00:00');