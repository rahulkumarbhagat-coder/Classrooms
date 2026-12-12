import express from "express";
import { User } from '../models/User.js';
import { asyncHandler, authMiddleware } from '../middleware/auth.js';

export const authRouter = express.Router();

// Register new user (the Firebase account already exists; this creates their profile)
authRouter.post('/new-user', authMiddleware, asyncHandler(async (req, res) => {
    const { uid, email } = req.user;

    const existingUser = await User.findOne({ firebaseUid: uid });
    if (existingUser) {
        return res.status(400).json({ error: 'User already exists' });
    }

    const firstName = String(req.body?.firstName ?? '').trim().slice(0, 50);
    const lastName = String(req.body?.lastName ?? '').trim().slice(0, 50);
    const { isTeacher } = req.body ?? {};
    if (!firstName || !lastName || typeof isTeacher !== 'boolean') {
        return res.status(400).json({ error: 'Please provide firstName, lastName, and role'});
    }
    if (!email) {
        return res.status(400).json({ error: 'Your account has no email address' });
    }

    const newUser = await User.create({
        firebaseUid: uid,
        email,
        firstName,
        lastName,
        isTeacher,
        classrooms: [],
        quizzes: []
    });

    res.status(201).json(newUser);
}));

// Get existing user
authRouter.get('/user', authMiddleware, asyncHandler(async (req, res) => {
    const user = await User.findOne({ firebaseUid: req.user.uid });
    if (!user) {
        return res.status(404).json({ error: 'User not found' });
    }
    res.status(200).json(user);
}));
