import mongoose, { Document, Model, Schema } from "mongoose";

const reviewSchema = new Schema({
    user: { type: new Schema({ userId: { type: String, required: true, }, name: { type: String }, }), },
    rating: { type: Number, default: 0,},
    comment: { type: String, },
    commentReplies: [Object],
  });

const quizOptionSchema = new Schema({
    optionId: { type: String, required: true },
    text: { type: String, required: true },
    isCorrect: { type: Boolean, required: true }
});

const quizQuestionSchema = new Schema({
    questionId: { type: String, required: true },
    text: { type: String, required: true },
    options: [quizOptionSchema]
});

// New schema to store user quiz responses
const quizResponseSchema = new Schema({
    userId: { type: String, required: true },
    questionId: { type: String, required: true },
    selectedOptionId: { type: String, required: true },
    isCorrect: { type: Boolean, required: true },
    submittedAt: { type: Date, default: Date.now },
});

const recordingSchema = new Schema({
    chapterId: { type: String },
    title: { type: String, required: true },
    videoUrl: { type: String, required: true },
    durationMinutes: { type: Number },
    recordedAt: { type: Date, default: Date.now },
});

const scheduleEventSchema = new Schema({
    title: { type: String, required: true },
    startTime: { type: Date, required: true },
    durationMinutes: { type: Number, default: 60 },
    joinUrl: { type: String },
    type: { type: String, enum: ["class", "office-hours"], default: "class" },
    bookedBy: { type: String }, // clerkUserId of the student who booked office hours
    note: { type: String },
});

const resourceSchema = new Schema({
    title: { type: String, required: true },
    url: { type: String, required: true },
    description: { type: String },
    createdAt: { type: Date, default: Date.now },
});

const downloadSchema = new Schema({
    title: { type: String, required: true },
    fileUrl: { type: String, required: true },
    fileType: { type: String },
    createdAt: { type: Date, default: Date.now },
});

const discussionReplySchema = new Schema({
    replyId: { type: String, required: true },
    userId: { type: String, required: true },
    userName: { type: String, required: true },
    content: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
});

const discussionPostSchema = new Schema({
    postId: { type: String, required: true },
    userId: { type: String, required: true },
    userName: { type: String, required: true },
    title: { type: String, required: true },
    content: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
    replies: [discussionReplySchema],
});

const commentSchema = new Schema({
  commentId: {type: String,required: true,}, 
  userId: { type: Schema.Types.ObjectId, ref: "Users", required: true },
  text: { type: String, required: true,},
  timestamp: { type: String, required: true,},
});

const chapterSchema = new Schema({
    chapterId: { type: String, required: true,},
    type: {type: String, enum: ["Text", "Quiz", "Video"], required: true,},
    title: { type: String, required: true, },
    content: { type: String, required: true, },
    comments: { type: Array, schema: [commentSchema],},
    video: { type: String, },
    quiz: [quizQuestionSchema],
    hasHomework: { type: Boolean, default: false },
    assignmentTitle: { type: String },
    dueDate: { type: Date },
    duration: { type: String, default: "0min" }, // (e.g., "4min")
});

const homeworkSubmissionSchema = new Schema({
    userId: { type: String, required: true },
    chapterId: { type: String, required: true },
    content: { type: String, required: true },
    submittedAt: { type: Date, default: Date.now },
    graded: { type: Boolean, default: false },
    grade: { type: Number },
});

const sectionSchema = new Schema({
    sectionId: {type: String, required: true, },
    sectionTitle: { type: String, required: true, },
    sectionDescription: { type: String, },
    chapters: { type: Array, schema: [chapterSchema],},
    duration: { type: String, default: "0min" }, // (e.g., "1h 18min")
});

const courseSchema = new Schema({
    teacherId: { type: String, required: true },
    teacherName: { type: String, required: true, },
    title: { type: String, required: true, },
    description: { type: String, },
    category: { type: String, required: true, },
    image: { type: String, },
    price: { type: Number, },
    level: { type: String, required: true, enum: ["Beginner", "Intermediate", "Advanced"],},
    status: { type: String, required: true, enum: ["Draft", "Published"], },
    sections: { type: Array, schema: [sectionSchema],},
    reviews: [reviewSchema],
    ratings: { type: Number, default: 0, },
    enrollments: { type: Array, schema: [ 
        new Schema({userId: 
            { type: String, required: true, }, 
        }), ],
    },
    quizResponses: [quizResponseSchema],
    homeworkSubmissions: [homeworkSubmissionSchema],
    recordings: [recordingSchema],
    scheduleEvents: [scheduleEventSchema],
    resources: [resourceSchema],
    downloads: [downloadSchema],
    discussions: [discussionPostSchema],
    duration: { type: String, default: "0min" },
}, { timestamps: true, });

const Course = mongoose.model("Courses", courseSchema);
export default Course;
