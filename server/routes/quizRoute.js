import express from 'express'
import multer from 'multer'
import { createQuiz } from '../controllers/createQuiz.js'
import answerCheck from '../controllers/answerCheck.js'
import { getClassroomQuiz, getMyQuizzes } from '../controllers/getQuiz.js'
import { startAttempt, submitAttempt } from '../controllers/attempts.js'
import updateQuiz from '../controllers/updateQuiz.js'
import deleteQuiz from '../controllers/deleteQuiz.js'
import { asyncHandler, requireStudent, requireTeacher, requireUser } from '../middleware/auth.js'
import { createRateLimiter } from '../middleware/rateLimit.js'

export const quizRouter = express.Router()

// Photos are only read once to build the quiz, so keep them in memory instead of leaving files on disk.
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 8 * 1024 * 1024, files: 1 },
    fileFilter: (req, file, cb) =>
        ['image/png', 'image/jpeg', 'image/webp'].includes(file.mimetype)
            ? cb(null, true)
            : cb(Object.assign(new Error('Please upload a PNG, JPG or WebP image.'), { status: 400 })),
})

// Every generation costs money, so one teacher can only make so many per hour.
const generationLimit = createRateLimiter({ windowMs: 60 * 60 * 1000, max: 20, message: 'You’ve generated a lot of quizzes in the last hour. Please wait a bit and try again.' })
const checkLimit = createRateLimiter({ windowMs: 5 * 60 * 1000, max: 60 })

// ---- Teachers -------------------------------------------------------------------------
quizRouter.post('/create', ...requireTeacher, generationLimit, upload.single('image'), asyncHandler(createQuiz))
quizRouter.get('/mine', ...requireTeacher, asyncHandler(getMyQuizzes))
quizRouter.post('/update-quiz', ...requireTeacher, asyncHandler(updateQuiz))
quizRouter.delete('/delete-quiz', ...requireTeacher, asyncHandler(deleteQuiz))
quizRouter.post('/check', ...requireTeacher, checkLimit, asyncHandler(answerCheck)) // preview grading

// ---- Students -------------------------------------------------------------------------
quizRouter.post('/start', ...requireStudent, asyncHandler(startAttempt))
quizRouter.post('/submit', ...requireStudent, asyncHandler(submitAttempt))

// ---- Both -----------------------------------------------------------------------------
quizRouter.get('/get-class-quiz/:id', ...requireUser, asyncHandler(getClassroomQuiz))
