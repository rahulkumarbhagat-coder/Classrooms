import mongoose from 'mongoose';
import { Classroom } from '../models/Classroom.js';
import { Quiz } from '../models/Quiz.js';

/* Who may touch what. Every controller that changes or reads private data asks here first. */

export const isObjectId = (value) => typeof value === 'string' && mongoose.Types.ObjectId.isValid(value) && String(new mongoose.Types.ObjectId(value)) === value;

export const teachesClass = (classroom, uid) => Boolean(classroom) && (classroom.teachers ?? []).map(String).includes(String(uid));

export const hasStudent = (classroom, userId) => Boolean(classroom) && (classroom.students ?? []).map(String).includes(String(userId));

/**
 * A quiz can be managed by the teacher who made it, or (for quizzes made before `createdBy` existed)
 * by any teacher of the class it belongs to.
 */
export async function canManageQuiz(quiz, dbUser, uid) {
  if (!quiz || !dbUser?.isTeacher) return false;
  if (quiz.createdBy) return String(quiz.createdBy) === String(dbUser._id);
  if (!quiz.classroom) return false;
  return teachesClass(await Classroom.findById(quiz.classroom).select('teachers'), uid);
}

/** Loads a quiz the teacher may manage, or answers the request itself with 400/404/403 and returns null. */
export async function loadManagedQuiz(quizId, req, res) {
  if (!isObjectId(String(quizId ?? ''))) {
    res.status(400).json({ error: 'A valid quiz id is required' });
    return null;
  }
  const quiz = await Quiz.findById(quizId);
  if (!quiz) {
    res.status(404).json({ error: 'Quiz not found' });
    return null;
  }
  if (!(await canManageQuiz(quiz, req.dbUser, req.user.uid))) {
    res.status(403).json({ error: 'You can only change your own quizzes' });
    return null;
  }
  return quiz;
}
