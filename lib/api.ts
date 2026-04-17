import type {
  LoginRequest,
  RegisterRequest,
  AuthResponse,
  UserResponse,
  QuizResponse,
  CreateQuizRequest,
  QuestionRequest,
  QuestionResponse,
  StartQuizResponse,
  SubmitQuizRequest,
  QuizSubmissionResponse,
  QuizAttemptDTO,
  PageResponse,
  RoleAssignRequest,
  ApiMessageResponse,
  LeaderboardEntryDTO,
  LeaderboardResponse,
  AIQuizGenerateRequest,
  ExcelQuizPreviewResponse,
  AssignQuizRequest,
} from "./types";
import { normalizePage } from "./paging";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8090";

class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.name = "ApiError";
  }
}

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("quiz_token");
}

async function request<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    ...((options.headers as Record<string, string>) || {}),
  };

  // Only set default Content-Type if not using FormData
  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  // Prepend API_BASE_URL if the URL is relative
  const fullUrl = url.startsWith("http") ? url : `${API_BASE_URL}${url}`;

  const res = await fetch(fullUrl, {
    ...options,
    headers,
  });

  if (res.status === 401) {
    if (typeof window !== "undefined") {
      localStorage.removeItem("quiz_token");
      localStorage.removeItem("quiz_user");
      window.location.href = "/login";
    }
    throw new ApiError("Unauthorized", 401);
  }

  if (!res.ok) {
    let message = "Request failed";
    try {
      const body = await res.json();
      message = body.message || body.error || message;
    } catch {
      // ignore parse errors
    }
    throw new ApiError(message, res.status);
  }

  // Handle 204 No Content
  if (res.status === 204) {
    return undefined as T;
  }

  return res.json();
}

// Auth
export async function login(data: LoginRequest): Promise<AuthResponse> {
  return request<AuthResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function register(data: RegisterRequest): Promise<UserResponse> {
  return request<UserResponse>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// Quizzes
export async function getQuizzes(
  page = 0,
  size = 10
): Promise<PageResponse<QuizResponse>> {
  const raw = await request<unknown>(`/api/quizzes?page=${page}&size=${size}`);
  return normalizePage<QuizResponse>(raw);
}

export async function getQuizById(id: string): Promise<QuizResponse> {
  return request<QuizResponse>(`/api/quizzes/${id}`);
}

export async function getQuizByTitle(title: string): Promise<QuizResponse> {
  return request<QuizResponse>(
    `/api/quizzes/by-title?title=${encodeURIComponent(title)}`
  );
}

export async function createQuiz(
  data: CreateQuizRequest
): Promise<QuizResponse> {
  return request<QuizResponse>("/api/quizzes", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateQuiz(
  id: string,
  data: Partial<CreateQuizRequest>
): Promise<QuizResponse> {
  return request<QuizResponse>(`/api/quizzes/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteQuiz(id: string): Promise<ApiMessageResponse> {
  return request<ApiMessageResponse>(`/api/quizzes/${id}`, {
    method: "DELETE",
  });
}

export async function toggleQuizActive(id: string): Promise<QuizResponse> {
  return request<QuizResponse>(`/api/quizzes/${id}/active`, {
    method: "PATCH",
  });
}

// Questions
export async function addQuestionToQuiz(
  quizId: string,
  data: QuestionRequest
): Promise<QuestionResponse> {
  return request<QuestionResponse>(`/api/questions/quiz/${quizId}`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateQuestion(
  questionId: string,
  data: QuestionRequest
): Promise<QuestionResponse> {
  return request<QuestionResponse>(`/api/questions/${questionId}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteQuestion(
  questionId: string
): Promise<ApiMessageResponse> {
  return request<ApiMessageResponse>(`/api/questions/${questionId}`, {
    method: "DELETE",
  });
}

export async function getQuestionsByQuiz(
  quizId: string
): Promise<QuestionResponse[]> {
  return request<QuestionResponse[]>(`/api/questions/quiz/${quizId}`);
}

export async function searchQuestions(
  text: string
): Promise<QuestionResponse[]> {
  return request<QuestionResponse[]>(
    `/api/questions/search?text=${encodeURIComponent(text)}`
  );
}

// Attempts
export async function startQuizAttempt(
  quizId: string
): Promise<StartQuizResponse> {
  return request<StartQuizResponse>(`/api/attempts/start/${quizId}`, {
    method: "POST",
  });
}

export async function submitQuiz(
  data: SubmitQuizRequest
): Promise<QuizSubmissionResponse> {
  return request<QuizSubmissionResponse>("/api/attempts/submit", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getAttemptHistory(): Promise<QuizAttemptDTO[]> {
  return request<QuizAttemptDTO[]>("/api/attempts/history");
}

export async function getAttemptReview(attemptId: string): Promise<import("./types").ReviewResponse> {
  return request<import("./types").ReviewResponse>(`/api/attempts/${attemptId}/review`);
}

// Notifications
export async function getNotifications(): Promise<import("./types").NotificationResponse> {
  return request<import("./types").NotificationResponse>("/api/notifications");
}

export async function markNotificationAsRead(notificationId: string): Promise<import("./types").NotificationDTO> {
  return request<import("./types").NotificationDTO>(`/api/notifications/${notificationId}/read`, {
    method: "PATCH",
  });
}

export async function markAllNotificationsAsRead(): Promise<ApiMessageResponse> {
  return request<ApiMessageResponse>("/api/notifications/read-all", {
    method: "PATCH",
  });
}

export async function getQuizLeaderboard(
  quizId: string
): Promise<LeaderboardEntryDTO[]> {
  return request<LeaderboardEntryDTO[]>(`/api/attempts/leaderboard/${quizId}`);
}

// Enhanced leaderboard
export async function getEnhancedLeaderboard(
  quizId: string,
  limit: number = 10,
  page: number = 0
): Promise<LeaderboardResponse> {
  return request<LeaderboardResponse>(
    `/api/attempts/leaderboard/${quizId}/enhanced?limit=${limit}&page=${page}`
  );
}

// Download PDF
export async function downloadQuizPdf(quizId: string, includeAnswers: boolean = false): Promise<void> {
  const token = getToken();
  const url = `${API_BASE_URL}/api/quizzes/${quizId}/pdf?includeAnswers=${includeAnswers}`;
  
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error("Failed to download PDF");
  }

  const blob = await response.blob();
  const downloadUrl = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = downloadUrl;
  link.download = includeAnswers ? "quiz-answer-key.pdf" : "quiz-questions.pdf";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(downloadUrl);
}

// Download Excel
export async function downloadQuizExcel(quizId: string): Promise<void> {
  const token = getToken();
  const url = `${API_BASE_URL}/api/quizzes/${quizId}/export`;
  
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error("Failed to download Excel");
  }

  const blob = await response.blob();
  const downloadUrl = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = downloadUrl;
  link.download = `quiz-results-${quizId}.xlsx`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(downloadUrl);
}

// Users
export async function getUsers(
  page = 0,
  size = 10
): Promise<PageResponse<UserResponse>> {
  const raw = await request<unknown>(`/api/users?page=${page}&size=${size}`);
  return normalizePage<UserResponse>(raw);
}

export async function getUserByEmail(email: string): Promise<UserResponse> {
  return request<UserResponse>(
    `/api/users/email/${encodeURIComponent(email)}`
  );
}

export async function assignRole(
  userId: string,
  data: RoleAssignRequest
): Promise<ApiMessageResponse> {
  return request<ApiMessageResponse>(`/api/users/${userId}/role`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

// Get students with optional email filter
export async function getStudents(emailFilter?: string): Promise<UserResponse[]> {
  const url = emailFilter 
    ? `/api/users/students?email=${encodeURIComponent(emailFilter)}`
    : "/api/users/students";
  return request<UserResponse[]>(url);
}

// Assign quiz to students
export async function assignQuizToStudents(
  quizId: string,
  data: AssignQuizRequest
): Promise<ApiMessageResponse> {
  return request<ApiMessageResponse>(`/api/quizzes/${quizId}/assign`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// Get assigned students for a quiz
export async function getAssignedStudents(quizId: string): Promise<UserResponse[]> {
  return request<UserResponse[]>(`/api/quizzes/${quizId}/assigned-students`);
}

// AI & Import
export async function generateAIQuiz(
  data: AIQuizGenerateRequest
): Promise<ExcelQuizPreviewResponse> {
  return request<ExcelQuizPreviewResponse>("/api/ai/quizzes/generate", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function previewExcelUpload(
  file: File
): Promise<ExcelQuizPreviewResponse> {
  const formData = new FormData();
  formData.append("file", file);

  return request<ExcelQuizPreviewResponse>("/api/quizzes/preview-upload", {
    method: "POST",
    body: formData,
  });
}

export async function confirmExcelUpload(
  data: ExcelQuizPreviewResponse
): Promise<QuizResponse> {
  return request<QuizResponse>("/api/quizzes/confirm-upload", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// SWR fetcher
export const fetcher = <T>(url: string): Promise<T> => request<T>(url);

// SWR fetcher for paginated endpoints (normalizes Spring `Page<T>`).
export const pageFetcher = async <T>(url: string): Promise<PageResponse<T>> => {
  const raw = await request<unknown>(url);
  return normalizePage<T>(raw);
};


// ============================================
// CODING TEST API FUNCTIONS
// ============================================

// Coding Questions
export async function getCodingQuestions(): Promise<any[]> {
  return request<any[]>("/api/coding-questions");
}

export async function getCodingQuestion(id: string): Promise<any> {
  return request<any>(`/api/coding-questions/${id}`);
}

export async function getCodingQuestionsByDifficulty(difficulty: string): Promise<any[]> {
  return request<any[]>(`/api/coding-questions/by-difficulty/${difficulty}`);
}

export async function createCodingQuestion(data: {
  title: string;
  description: string;
  difficulty: string;
  timeLimit?: number;
  memoryLimit?: number;
  testCases: Array<{
    input: string;
    expectedOutput: string;
    isHidden: boolean;
  }>;
}): Promise<any> {
  return request<any>("/api/coding-questions", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateCodingQuestion(id: string, data: {
  title: string;
  description: string;
  difficulty: string;
  timeLimit?: number;
  memoryLimit?: number;
  testCases: Array<{
    input: string;
    expectedOutput: string;
    isHidden: boolean;
  }>;
}): Promise<any> {
  return request<any>(`/api/coding-questions/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteCodingQuestion(id: string): Promise<ApiMessageResponse> {
  return request<ApiMessageResponse>(`/api/coding-questions/${id}`, {
    method: "DELETE",
  });
}

export async function toggleCodingQuestionActive(id: string): Promise<any> {
  return request<any>(`/api/coding-questions/${id}/active`, {
    method: "PATCH",
  });
}

// Code Execution
export async function runCode(data: {
  questionId: string;
  code: string;
  language: string;
}): Promise<any> {
  return request<any>("/api/coding-questions/run", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function submitCode(data: {
  questionId: string;
  code: string;
  language: string;
}): Promise<any> {
  return request<any>("/api/coding-questions/submit", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// Submissions
export async function getCodingSubmissionHistory(): Promise<any[]> {
  return request<any[]>("/api/coding-questions/submissions/history");
}

export async function getCodingSubmission(submissionId: string): Promise<any> {
  return request<any>(`/api/coding-questions/submissions/${submissionId}`);
}

export async function getMyBestSubmission(questionId: string): Promise<any> {
  return request<any>(`/api/coding-questions/${questionId}/my-best-submission`);
}

// AI Coding Question Generation
export async function generateAICodingQuestion(data: {
  topic: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  visibleTestCases: number;
  hiddenTestCases: number;
}): Promise<any> {
  return request<any>("/api/ai/coding-questions/generate", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function saveCodingQuestion(data: any): Promise<any> {
  return request<any>("/api/coding-questions", {
    method: "POST",
    body: JSON.stringify(data),
  });
}


// ============================================
// CODING TEST API FUNCTIONS
// ============================================

// Coding Test Management
export async function getCodingTests(): Promise<any[]> {
  return request<any[]>("/api/coding-tests");
}

export async function getCodingTest(id: string): Promise<any> {
  return request<any>(`/api/coding-tests/${id}`);
}

export async function createCodingTest(data: {
  title: string;
  description: string;
  durationInMins?: number;
  startTime?: string;
  endTime?: string;
  questionIds: string[];
}): Promise<any> {
  return request<any>("/api/coding-tests", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateCodingTest(id: string, data: {
  title: string;
  description: string;
  durationInMins?: number;
  startTime?: string;
  endTime?: string;
  questionIds: string[];
}): Promise<any> {
  return request<any>(`/api/coding-tests/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteCodingTest(id: string): Promise<ApiMessageResponse> {
  return request<ApiMessageResponse>(`/api/coding-tests/${id}`, {
    method: "DELETE",
  });
}

export async function toggleCodingTestActive(id: string): Promise<any> {
  return request<any>(`/api/coding-tests/${id}/active`, {
    method: "PATCH",
  });
}

// Assignment
export async function assignCodingTestToStudents(testId: string, data: {
  studentIds: string[];
}): Promise<ApiMessageResponse> {
  return request<ApiMessageResponse>(`/api/coding-tests/${testId}/assign`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getCodingTestAssignedStudents(testId: string): Promise<UserResponse[]> {
  return request<UserResponse[]>(`/api/coding-tests/${testId}/assigned-students`);
}

export async function getMyCodingTestAssignments(): Promise<any[]> {
  return request<any[]>("/api/coding-tests/my-assignments");
}

// Attempt
export async function startCodingTest(testId: string): Promise<any> {
  return request<any>(`/api/coding-tests/${testId}/start`, {
    method: "POST",
  });
}

export async function submitCodingTest(data: {
  attemptId: string;
  submissionIds: Record<string, string>;
}): Promise<any> {
  return request<any>("/api/coding-tests/submit", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getMyCodingTestAttempts(): Promise<any[]> {
  return request<any[]>("/api/coding-tests/attempts/my-attempts");
}

export async function getCodingTestAttempt(attemptId: string): Promise<any> {
  return request<any>(`/api/coding-tests/attempts/${attemptId}`);
}

export async function getCodingTestLeaderboard(testId: string): Promise<any[]> {
  return request<any[]>(`/api/coding-tests/${testId}/leaderboard`);
}
