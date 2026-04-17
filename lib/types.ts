// Auth
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  email: string;
  roles: string[];
}

// User
export interface UserResponse {
  id: string;
  name: string;
  email: string;
  role: string[];
}

export interface RoleAssignRequest {
  role: string;
}

// Quiz
export interface QuizResponse {
  id: string;
  title: string;
  description: string;
  durationInMins?: number;
  isActive?: boolean;
  startTime?: string; // ISO datetime string
  endTime?: string; // ISO datetime string
  questions: QuestionResponse[];
}

export interface CreateQuizRequest {
  title: string;
  description: string;
  durationInMins?: number;
  questions: QuestionRequest[];
  assignedStudentIds?: string[]; // Optional: student IDs to assign quiz to
  startTime?: string; // ISO datetime string for scheduled quizzes
  endTime?: string; // ISO datetime string for scheduled quizzes
}

export interface AssignQuizRequest {
  studentIds: string[];
}

export interface QuestionResponse {
  id: string;
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  mark?: number;
  correctAnswers?: string[]; // For teachers to see correct answers
}

export interface QuestionRequest {
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctAnswer?: "A" | "B" | "C" | "D"; // For single answer
  correctAnswers?: string[]; // For multiple answers (e.g., ["A", "B"])
  mark?: number; // Marks for this question (default 1)
}

// Attempt
export interface StartQuizResponse {
  attemptId: string;
  quizId: string;
  startedAt: string;
  status: string;
}

export interface SubmitQuizRequest {
  attemptId: string;
  answers: AnswerRequest[];
}

export interface AnswerRequest {
  questionId: string;
  selectedOption?: string; // For single answer
  selectedOptions?: string[]; // For multiple answers
}

export interface QuizSubmissionResponse {
  totalQuestions: number;
  correctAnswers: number;
  score: number;
  submittedAt: string;
  status: string;
}

export interface QuizAttemptDTO {
  quizAttemptId: string;
  quizId: string;
  userId: string;
  score: number;
  startTime: string;
  endTime: string;
  status: string;
}

export interface ReviewAnswerDTO {
  questionId: string;
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctAnswer: string;
  selectedAnswer: string | null;
  isCorrect: boolean;
  marksObtained: number;
  totalMarks: number;
}

export interface ReviewResponse {
  attemptId: string;
  quizTitle: string;
  totalScore: number;
  maxScore: number;
  correctAnswers: number;
  totalQuestions: number;
  accuracy: number;
  startTime: string;
  endTime: string;
  submittedAt: string;
  answers: ReviewAnswerDTO[];
}

export interface NotificationDTO {
  id: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationResponse {
  notifications: NotificationDTO[];
  unreadCount: number;
}

export interface LeaderboardEntryDTO {
  quizId: string;
  userId: string;
  userName: string;
  userEmail: string;
  score: number;
  totalMarks: number;
  totalQuestions: number;
  correctAnswers: number;
  accuracy: number;
  timeTakenSeconds: number;
  rank: number;
  startTime: string;
  endTime: string;
}

export interface LeaderboardStatsDTO {
  totalParticipants: number;
  averageScore: number;
  averageAccuracy: number;
  highestScore: number;
  lowestScore: number;
}

export interface LeaderboardResponse {
  entries: LeaderboardEntryDTO[];
  stats: LeaderboardStatsDTO;
  currentUserEntry: LeaderboardEntryDTO | null;
  totalEntries: number;
  page: number;
  size: number;
}

// Common
// Backend returns Spring Data `Page<T>` for list endpoints.
export interface SpringPage<T> {
  content: T[];
  number: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first?: boolean;
  last?: boolean;
  empty?: boolean;
  numberOfElements?: number;
}

// Frontend-normalized page shape used across the UI.
export interface PageResponse<T> {
  data: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
}

export interface ApiMessageResponse {
  message: string;
}

// Role enum matching backend
export type Role = "STUDENT" | "TEACHER" | "ADMIN";
export type Option = "A" | "B" | "C" | "D";
export type AttemptStatus = "IN_PROGRESS" | "ATTEMPTED";

// New Types for AI and Import features
export interface AIQuizGenerateRequest {
  topic: string;
  numberOfQuestions: number;
}

export interface ExcelQuizPreviewResponse {
  title: string;
  description?: string;
  durationInMins?: number;
  questions: QuestionRequest[];
  totalQuestions: number;
}
