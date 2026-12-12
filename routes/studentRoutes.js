const express = require('express');
const router = express.Router();

const Student = require('../models/Student');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

// Apply authentication to all routes
router.use(authMiddleware);


// ========================================
// GET LOGGED-IN STUDENT PROFILE
// ========================================
router.get('/my', roleMiddleware('student'), async (req, res) => {
    try {
        const student = await Student.findOne({
            user: req.user.id
        });

        if (!student) {
            return res.status(404).json({
                success: false,
                message: 'Student profile is not linked to your account.'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Student profile fetched successfully',
            data: student
        });

    } catch (error) {
        console.error('Student Profile Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
});


// ========================================
// ADD NEW STUDENT
// ========================================
router.post('/', roleMiddleware('faculty', 'admin'), async (req, res) => {
    try {
        const {
            name,
            rollNumber,
            email,
            department,
            semester,
            section,
            marks,
            attendance
        } = req.body;

        // Validate required fields
        if (!name || !rollNumber || !email) {
            return res.status(400).json({
                success: false,
                message: 'Name, roll number and email are required.'
            });
        }

        // Validate marks
        let studentMarks = [];

        if (Array.isArray(marks)) {
            studentMarks = marks.map(Number);
        } else if (marks !== undefined && marks !== '') {
            studentMarks = [Number(marks)];
        }

        if (
            studentMarks.some(
                mark => !Number.isFinite(mark) || mark < 0 || mark > 100
            )
        ) {
            return res.status(400).json({
                success: false,
                message: 'Each mark must be a number between 0 and 100.'
            });
        }

        // Check duplicate roll number
        const existingRollNumber = await Student.findOne({
            rollNumber: rollNumber.trim()
        });

        if (existingRollNumber) {
            return res.status(409).json({
                success: false,
                message: 'Roll number already exists.'
            });
        }

        // Check duplicate email
        const existingEmail = await Student.findOne({
            email: email.trim().toLowerCase()
        });

        if (existingEmail) {
            return res.status(409).json({
                success: false,
                message: 'Email already exists.'
            });
        }

        // Create student
        const student = new Student({
            name,
            rollNumber,
            email,
            department,
            semester,
            section,
            marks: studentMarks,
            attendance
        });

        // Save to MongoDB
        await student.save();

        return res.status(201).json({
            success: true,
            message: 'Student added successfully!',
            data: student
        });

    } catch (error) {
        console.error('Add Student Error:', error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: 'Roll number or email already exists.'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Failed to add student.',
            error: error.message
        });
    }
});


// ========================================
// GET ALL STUDENTS
// ========================================
router.get('/', roleMiddleware('faculty', 'admin'), async (req, res) => {
    try {
        const students = await Student.find().sort({
            createdAt: -1
        });

        return res.status(200).json({
            success: true,
            count: students.length,
            data: students
        });

    } catch (error) {
        console.error('Get Students Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch students.',
            error: error.message
        });
    }
});


module.exports = router;