
const express = require('express');
const Marks = require('../models/marks');
const Student = require('../models/Student');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(authMiddleware);

// FACULTY: Upload marks
router.post(
    '/',
    roleMiddleware('faculty'),
    async (req, res) => {
        try {
            const {
                studentId,
                subject,
                examType,
                totalMarks,
                obtainedMarks
            } = req.body;

            if (
                !studentId ||
                !subject ||
                !examType ||
                totalMarks == null ||
                obtainedMarks == null
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'All fields are required.'
                });
            }

            const student = await Student.findById(studentId);

            if (!student) {
                return res.status(404).json({
                    success: false,
                    message: 'Student not found.'
                });
            }

            const marks = await Marks.create({
                student: studentId,
                subject,
                examType,
                totalMarks,
                obtainedMarks,
                uploadedBy: req.user.id
            });

            res.status(201).json({
                success: true,
                message: 'Marks uploaded successfully.',
                data: marks
            });

        } catch (error) {
            res.status(400).json({
                success: false,
                message: error.message
            });
        }
    }
);

// STUDENT: View own marks
router.get(
    '/my',
    roleMiddleware('student'),
    async (req, res) => {
        try {
            const student = await Student.findOne({
                user: req.user.id
            });

            if (!student) {
                return res.status(404).json({
                    success: false,
                    message: 'Student profile not linked to account.'
                });
            }

            const marks = await Marks.find({
                student: student._id
            }).sort({ createdAt: -1 });

            res.json({
                success: true,
                total: marks.length,
                data: marks
            });

        } catch (error) {
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }
);

// FACULTY: View all marks
router.get(
    '/',
    roleMiddleware('faculty'),
    async (req, res) => {
        try {
            const marks = await Marks.find()
                .populate('student', 'name rollNumber')
                .populate('uploadedBy', 'name email')
                .sort({ createdAt: -1 });

            res.json({
                success: true,
                total: marks.length,
                data: marks
            });

        } catch (error) {
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }
);

// FACULTY: View marks of one student
router.get(
    '/student/:studentId',
    roleMiddleware('faculty'),
    async (req, res) => {
        try {
            const marks = await Marks.find({
                student: req.params.studentId
            }).sort({ createdAt: -1 });

            res.json({
                success: true,
                data: marks
            });

        } catch (error) {
            res.status(400).json({
                success: false,
                message: error.message
            });
        }
    }
);

module.exports = router;
