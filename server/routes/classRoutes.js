import express from "express";
import { Classroom } from '../models/Classroom.js';
import { Quiz } from '../models/Quiz.js';
import { Attempt } from '../models/Attempt.js';
import { User } from '../models/User.js';
import { asyncHandler, requireStudent, requireTeacher, requireUser } from '../middleware/auth.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { getUserClassrooms } from '../controllers/getQuiz.js';
import { isObjectId, hasStudent, teachesClass } from '../services/access.js';
import { createUniqueInviteCode, normaliseInviteCode } from '../services/inviteCode.js';

export const classRouter = express.Router();

// Invite codes are short, so guessing them has to be slow.
const joinLimit = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 15, message: 'Too many attempts. Please wait a few minutes and try again.' });

const codeExists = async (code) => Boolean(await Classroom.exists({ inviteCode: code }));

/** Reads the class form fields. Returns { details } or { error }. */
const parseClassDetails = (input) => {
    const field = (value, max) => String(value ?? '').trim().slice(0, max);
    const details = {
        name: field(input?.name, 80),
        subject: field(input?.subject, 60),
        gradeLevel: field(input?.gradeLevel, 20),
        description: field(input?.description, 400),
    };
    if (!details.name || !details.subject || !details.gradeLevel) {
        return { error: 'Please provide a class name, subject and grade level.' };
    }
    return { details };
};

/** Loads a class the signed-in teacher teaches, or answers with 400/404/403 and returns null. */
const loadTaughtClass = async (id, req, res) => {
    if (!isObjectId(String(id ?? ''))) {
        res.status(400).json({ error: 'Invalid classroom ID' });
        return null;
    }
    const classroom = await Classroom.findById(id);
    if (!classroom) {
        res.status(404).json({ error: 'Classroom not found' });
        return null;
    }
    if (!teachesClass(classroom, req.user.uid)) {
        res.status(403).json({ error: 'You can only change your own classes' });
        return null;
    }
    return classroom;
};

// Get all classrooms for the signed-in person (quizzes shaped for their role: students never get answer keys)
classRouter.get('/user-classrooms', ...requireUser, asyncHandler(getUserClassrooms));

// Create new classroom. The invite code is made here, never taken from the browser.
classRouter.post('/new-classroom', ...requireTeacher, asyncHandler(async (req, res) => {
    const parsed = parseClassDetails(req.body?.classDetails);
    if (parsed.error) return res.status(400).json({ error: parsed.error });

    const newClassroom = await Classroom.create({
        ...parsed.details,
        teachers: [req.user.uid.toString()],
        students: [],
        quizzes: [],
        inviteCode: await createUniqueInviteCode(codeExists),
    });
    await User.updateOne({ _id: req.dbUser._id }, { $addToSet: { classrooms: newClassroom._id } });

    res.status(201).json(newClassroom);
}));

// Students join a classroom with its invite code
classRouter.post('/join-classroom', ...requireStudent, joinLimit, asyncHandler(async (req, res) => {
    const inviteCode = normaliseInviteCode(req.body?.inviteCode);
    if (!inviteCode) return res.status(400).json({ error: 'Enter the class invite code (letters and numbers).' });

    const classroom = await Classroom.findOne({ inviteCode });
    if (!classroom) return res.status(404).json({ error: 'No class found with that invite code.' });
    if (hasStudent(classroom, req.dbUser._id)) return res.status(409).json({ error: 'You are already a member of this class.' });

    // $addToSet: joining can never add someone twice, even if two requests arrive together.
    await Classroom.updateOne({ _id: classroom._id }, { $addToSet: { students: req.dbUser._id } });
    await User.updateOne({ _id: req.dbUser._id }, { $addToSet: { classrooms: classroom._id } });

    res.status(200).json(classroom);
}));

// Update classroom details (own classes only)
classRouter.put('/update-classroom/:id', ...requireTeacher, asyncHandler(async (req, res) => {
    const classroom = await loadTaughtClass(req.params.id, req, res);
    if (!classroom) return undefined;

    const parsed = parseClassDetails(req.body?.classDetails);
    if (parsed.error) return res.status(400).json({ error: parsed.error });

    const update = { ...parsed.details };
    // A new invite code is generated here, so the browser can't pick (or collide with) one.
    if (req.body.classDetails.regenerateInviteCode === true) update.inviteCode = await createUniqueInviteCode(codeExists);

    const updated = await Classroom.findByIdAndUpdate(classroom._id, update, { new: true, runValidators: true });
    return res.status(200).json(updated);
}));

// Delete a classroom, and its quizzes with it
classRouter.delete('/delete-classroom/:id', ...requireTeacher, asyncHandler(async (req, res) => {
    const classroom = await loadTaughtClass(req.params.id, req, res);
    if (!classroom) return undefined;

    const quizIds = (await Quiz.find({ classroom: classroom._id }).select('_id')).map((q) => q._id);
    await Quiz.deleteMany({ _id: { $in: quizIds } });
    await Attempt.deleteMany({ quiz: { $in: quizIds } });
    await User.updateMany({ quizzes: { $in: quizIds } }, { $pull: { quizzes: { $in: quizIds } } });
    await User.updateMany({ classrooms: classroom._id }, { $pull: { classrooms: classroom._id } });
    await Classroom.deleteOne({ _id: classroom._id });

    return res.status(200).json({ message: 'Classroom deleted successfully' });
}));

// Details of students, for teachers. Only students who are in one of the teacher's own classes.
classRouter.post('/students-in-class', ...requireTeacher, asyncHandler(async (req, res) => {
    const { studentIds } = req.body ?? {};
    if (!Array.isArray(studentIds) || studentIds.length > 1000 || !studentIds.every((id) => isObjectId(String(id)))) {
        return res.status(400).json({ error: 'Valid student IDs array required' });
    }

    const taught = await Classroom.find({ teachers: req.user.uid }).select('students');
    const mine = new Set(taught.flatMap((c) => c.students.map(String)));
    const allowed = studentIds.filter((id) => mine.has(String(id)));

    const students = await User.find({ _id: { $in: allowed } }).select('firstName lastName email isTeacher');
    return res.status(200).json(students);
}));

// Remove a student from a classroom
classRouter.post('/remove-student', ...requireTeacher, asyncHandler(async (req, res) => {
    const { classroomId, studentId } = req.body ?? {};
    if (!classroomId || !isObjectId(String(studentId ?? ''))) {
        return res.status(400).json({ error: 'Classroom ID and student ID are required' });
    }
    const classroom = await loadTaughtClass(classroomId, req, res);
    if (!classroom) return undefined;

    // Both sides of the link: otherwise the student would still see the class (their list comes from their own profile).
    await Classroom.updateOne({ _id: classroom._id }, { $pull: { students: studentId } });
    await User.updateOne({ _id: studentId }, { $pull: { classrooms: classroom._id } });

    const updated = await Classroom.findById(classroom._id).populate('students').populate('quizzes');
    return res.status(200).json(updated);
}));
