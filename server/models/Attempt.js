import mongoose from 'mongoose';

// One row per time a student starts a quiz. It is what attempts, time limits and
// "already submitted" are enforced against, so none of that depends on the browser.
const attemptSchema = new mongoose.Schema({
    quiz: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    startedAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true },
    submittedAt: { type: Date, default: null }
});

attemptSchema.index({ quiz: 1, user: 1 });

export const Attempt = mongoose.model('Attempt', attemptSchema);
