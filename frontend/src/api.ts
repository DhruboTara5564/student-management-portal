import type {
  ApiResponse,
  AttendanceStatus,
  BulkCreateStudentsResult,
  CreateExamResult,
  CreateSessionResult,
  DashboardRow,
  DeleteStudentResult,
  Exam,
  ExamUpdateInput,
  UpdateExamResult,
  ExamListItem,
  ExamPublic,
  ExamSubmissionRow,
  MarkAttendanceResult,
  MeResponse,
  OkResult,
  Question,
  Section,
  SessionDetail,
  SessionListItem,
  Student,
  StudentInput,
  StudentUpdateInput,
  StartExamResult,
  SubmitExamResult,
} from 'portal-shared';

const BASE = '/api';

interface RequestOptions {
  method?: string;
  body?: unknown;
  redirectOnUnauthorized?: boolean;
}

// Every response is wrapped in { success, data, error }. Return data, throw error.
async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let res: Response;

  try {
    res = await fetch(BASE + path, {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      method: options.method || 'GET',
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new Error(
      'Unable to connect to the server. Please check your internet connection and try again.',
    );
  }

  if (res.status === 401 && options.redirectOnUnauthorized) {
    window.location.href = '/login';
    throw new Error('Your session has expired. Please log in again.');
  }

  const body: ApiResponse<T> | null = await res.json().catch(() => null);

  if (!body || !body.success) {
    throw new Error(body?.error || `Request failed (${res.status})`);
  }

  return body.data;
}

const sectionQuery = (section?: Section) => (section ? `?section=${encodeURIComponent(section)}` : '');

export const api = {
  login: (username: string, password: string) =>
    request<OkResult>('/login', { method: 'POST', body: { username, password } }),

  logout: () =>
    request<OkResult>('/logout', { method: 'POST', redirectOnUnauthorized: true }),

  me: () => request<MeResponse>('/me'),

  attendanceStatus: () => request<AttendanceStatus>('/attendance/status'),

  markAttendance: (roll_number: string) =>
    request<MarkAttendanceResult>('/attendance/mark', { method: 'POST', body: { roll_number } }),

  getExamPublic: (token: string) => request<ExamPublic>(`/exams/${token}`),

  startExam: (token: string, roll_number: string) =>
    request<StartExamResult>(`/exams/${token}/start`, { method: 'POST', body: { roll_number } }),

  submitExam: (token: string, roll_number: string, answers: (number | null)[]) =>
    request<SubmitExamResult>(`/exams/${token}/submit`, { method: 'POST', body: { roll_number, answers } }),

  getStudents: (section?: Section) =>
    request<Student[]>(`/students${sectionQuery(section)}`, { redirectOnUnauthorized: true }),

  addStudent: (student: StudentInput) =>
    request<Student>('/students', { method: 'POST', body: student, redirectOnUnauthorized: true }),

  updateStudent: (id: number, student: StudentUpdateInput) =>
    request<Student>(`/students/${id}`, { method: 'PUT', body: student, redirectOnUnauthorized: true }),

  deleteStudent: (id: number) =>
    request<DeleteStudentResult>(`/students/${id}`, { method: 'DELETE', redirectOnUnauthorized: true }),

  bulkAddStudents: (students: StudentInput[]) =>
    request<BulkCreateStudentsResult>('/students/bulk', { method: 'POST', body: { students }, redirectOnUnauthorized: true }),

  startSession: (section: Section, max_marks: number, expires_at?: string, name?: string) =>
    request<CreateSessionResult>('/sessions', { method: 'POST', body: { section, name, max_marks, expires_at }, redirectOnUnauthorized: true }),

  closeSession: (id: number) =>
    request<OkResult>(`/sessions/${id}/close`, { method: 'PATCH', redirectOnUnauthorized: true }),

  getSessions: () =>
    request<SessionListItem[]>('/sessions', { redirectOnUnauthorized: true }),

  getSession: (id: number) =>
    request<SessionDetail>(`/sessions/${id}`, { redirectOnUnauthorized: true }),

  createExam: (title: string, questions: Question[], starts_at: string, ends_at: string, story: string | null) =>
    request<CreateExamResult>('/exams', { method: 'POST', body: { title, questions, starts_at, ends_at, story }, redirectOnUnauthorized: true }),

  getExam: (id: number) =>
    request<Exam>(`/exams/${id}/detail`, { redirectOnUnauthorized: true }),

  updateExam: (id: number, body: ExamUpdateInput) =>
    request<UpdateExamResult>(`/exams/${id}`, { method: 'PUT', body, redirectOnUnauthorized: true }),

  getExams: () =>
    request<ExamListItem[]>('/exams', { redirectOnUnauthorized: true }),

  getExamSubmissions: (id: number) =>
    request<ExamSubmissionRow[]>(`/exams/${id}/submissions`, { redirectOnUnauthorized: true }),

  getDashboard: (section?: Section) =>
    request<DashboardRow[]>(`/dashboard${sectionQuery(section)}`, { redirectOnUnauthorized: true }),
};