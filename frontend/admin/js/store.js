// Quản lý trạng thái tập trung cho Cổng Quản Trị LTW3

const STORAGE_KEYS = {
  SESSION: "ltw3_admin_session_v1",
  CONFIG: "ltw3_admin_config_v1",
  THEME: "ltw3_admin_theme_v1",
};

export const DEFAULT_CONFIG = {
  authUrl: "http://localhost:8081",
  learningUrl: "http://localhost:8082",
  examUrl: "http://localhost:8083",
};

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export const store = {
  config: { ...DEFAULT_CONFIG, ...readJson(STORAGE_KEYS.CONFIG, {}) },
  session: readJson(STORAGE_KEYS.SESSION, null), // { mode: 'live' | 'preview', accessToken, refreshToken, user }
  theme: localStorage.getItem(STORAGE_KEYS.THEME) || "light",

  route: "overview",
  tabs: {
    users: "users",
    classrooms: "classrooms",
    curriculum: "tree",
    exams: "questions",
    schedules: "exam-schedules",
    insights: "leaderboard",
  },
  filters: {
    search: "",
    roleId: "",
    active: "",
    subjectId: "",
    classroomId: "",
    memberStatus: "",
    scheduleStatus: "",
    difficulty: "",
    questionType: "",
    attemptStatus: "",
    mockExamId: "",
    notifRead: "",
  },

  loading: false,
  error: null,
  sidebarOpen: false,

  // Dữ liệu đang nạp từ API / Preview
  data: {
    roles: [],
    users: [],
    refreshTokens: [],
    subjects: [],
    classrooms: [],
    classroomMembers: [],
    sections: [],
    lessons: [],
    classSchedules: [],
    classroomAssignments: [],
    questions: [],
    mockExams: [],
    examSchedules: [],
    examAttempts: [],
    leaderboard: [],
    topicStats: [],
    notifications: [],
  },
};

export function saveSession(session) {
  store.session = session;
  if (session) {
    localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(session));
  } else {
    localStorage.removeItem(STORAGE_KEYS.SESSION);
  }
}

export function saveConfig(partial) {
  store.config = {
    authUrl: (partial.authUrl || DEFAULT_CONFIG.authUrl).replace(/\/+$/, ""),
    learningUrl: (partial.learningUrl || DEFAULT_CONFIG.learningUrl).replace(/\/+$/, ""),
    examUrl: (partial.examUrl || DEFAULT_CONFIG.examUrl).replace(/\/+$/, ""),
  };
  localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(store.config));
}

export function setTheme(nextTheme) {
  store.theme = nextTheme === "dark" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", store.theme);
  localStorage.setItem(STORAGE_KEYS.THEME, store.theme);
}

export function isAdmin() {
  return store.session?.user?.roleName === "ADMIN";
}

export function isTeacherOrAdmin() {
  const role = store.session?.user?.roleName;
  return role === "ADMIN" || role === "TEACHER";
}

export function isPreviewMode() {
  return store.session?.mode === "preview";
}

export function resetFilters() {
  for (const key of Object.keys(store.filters)) {
    store.filters[key] = "";
  }
}

// Helper tra cứu nhanh tên từ ID chéo giữa 3 service
export function lookupUserName(userId) {
  if (userId == null) return "—";
  const found = store.data.users.find((u) => Number(u.id) === Number(userId));
  return found ? `${found.fullName} (@${found.username})` : `User #${userId}`;
}

export function lookupUserShort(userId) {
  if (userId == null) return "—";
  const found = store.data.users.find((u) => Number(u.id) === Number(userId));
  return found ? found.fullName : `User #${userId}`;
}

export function lookupSubjectName(subjectId) {
  if (subjectId == null) return "—";
  const found = store.data.subjects.find((s) => Number(s.id) === Number(subjectId));
  return found ? `${found.code} — ${found.name}` : `Môn #${subjectId}`;
}

export function lookupSubjectCode(subjectId) {
  if (subjectId == null) return "—";
  const found = store.data.subjects.find((s) => Number(s.id) === Number(subjectId));
  return found ? found.code : `#${subjectId}`;
}

export function lookupClassroomName(classroomId) {
  if (classroomId == null) return "Công khai (toàn trường)";
  const found = store.data.classrooms.find((c) => Number(c.id) === Number(classroomId));
  return found ? found.name : `Lớp #${classroomId}`;
}

export function lookupMockExamTitle(mockExamId) {
  if (!mockExamId) return "—";
  const found = store.data.mockExams.find((m) => m.id === mockExamId);
  return found ? found.title : mockExamId.slice(0, 8) + "…";
}
