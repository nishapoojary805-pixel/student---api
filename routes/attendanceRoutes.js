const express = require('express');

const router = express.Router();

const Attendance = require('../models/attendance');
const Student = require('../models/Student');

const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

// All routes require login
router.use(authMiddleware);


// STUDENT: View own attendance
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

        const attendance = await Attendance.find({
            student: student._id
        })
            .sort({ date: -1 });

        res.status(200).json({
            success: true,
            message: 'Attendance fetched successfully',
            student: {
                id: student._id,
                name: student.name,
                rollNumber: student.rollNumber
            },
            total: attendance.length,
            data: attendance
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});


// FACULTY: Mark attendance
router.post('/', roleMiddleware('faculty'), async (req, res) => {
    try {
        const { student, subject, date, status } = req.body;

        if (!student || !subject || !date || !status) {
            return res.status(400).json({
                success: false,
                message: 'All fields are required'
            });
        }

        if (!['Present', 'Absent', 'Late'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid attendance status'
            });
        }

        const studentExists = await Student.findById(student);

        if (!studentExists) {
            return res.status(404).json({
                success: false,
                message: 'Student not found'
            });
        }

        const attendance = await Attendance.create({
            student,
            subject: subject.trim(),
            date: new Date(date),
            status,
            markedBy: req.user.id
        });

        res.status(201).json({
            success: true,
            message: 'Attendance marked successfully',
            data: attendance
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: 'Attendance already marked for this student, subject and date'
            });
        }

        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});


// FACULTY: View all attendance
router.get('/', roleMiddleware('faculty'), async (req, res) => {
    try {
        const records = await Attendance.find()
            .populate('student', 'name rollNumber')
            .populate('markedBy', 'name email')
            .sort({ date: -1 });

        res.json({
            success: true,
            total: records.length,
            data: records
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});


// FACULTY: View attendance of one student
router.get(
    '/student/:studentId',
    roleMiddleware('faculty'),
    async (req, res) => {
        try {
            const student = await Student.findById(req.params.studentId);

            if (!student) {
                return res.status(404).json({
                    success: false,
                    message: 'Student not found'
                });
            }

            const records = await Attendance.find({
                student: student._id
            })
                .populate('markedBy', 'name email')
                .sort({ date: -1 });

            res.json({
                success: true,
                student: {
                    name: student.name,
                    rollNumber: student.rollNumber
                },
                total: records.length,
                data: records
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
