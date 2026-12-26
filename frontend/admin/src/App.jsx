// Shell ứng dụng chính của Cổng Quản Trị LTW3 (React 19 + Vite)

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "./components/Icons.jsx";
import { ConfirmModal, TableSkeleton, ToastStack } from "./components/Primitives.jsx";
import { createApiClient, DEFAULT_CONFIG, STORAGE_KEYS } from "./lib/api.js";
import { getInitials } from "./lib/formatters.js";
import { LoginView } from "./views/LoginView.jsx";
import { OverviewView } from "./views/OverviewView.jsx";
import { UsersView } from "./views/UsersView.jsx";
import { ClassroomsView } from "./views/ClassroomsView.jsx";
import { CurriculumView } from "./views/CurriculumView.jsx";
import { ExamsView } from "./views/ExamsView.jsx";
import { SchedulesView } from "./views/SchedulesView.jsx";
import { InsightsView } from "./views/InsightsView.jsx";

const ROUTE_META = {
  overview: { group: "Vận hành", label: "Tổng quan vận hành" },
  users: { group: "Quản trị hệ thống", label: "Tài khoản & Vai trò" },
  classrooms: { group: "Quản lý lớp học", label: "Môn học & Lớp học" },
  curriculum: { group: "Quản lý lớp học", label: "Chương trình & Lịch học" },
  exams: { group: "Thi trắc nghiệm & Thống kê", label: "Ngân hàng câu hỏi & Đề thi" },
  schedules: { group: "Thi trắc nghiệm & Thống kê", label: "Lịch thi & Giám sát" },
  insights: { group: "Thi trắc nghiệm & Thống kê", label: "Xếp hạng & Thông báo" },
};

const EMPTY_DATA = {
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
};

function readJsonStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function App() {
  const [config, setConfig] = useState(() => ({ ...DEFAULT_CONFIG, ...readJsonStorage(STORAGE_KEYS.CONFIG, {}) }));
  const [session, setSessionState] = useState(() => readJsonStorage(STORAGE_KEYS.SESSION, null));
  const [theme, setThemeState] = useState(() => localStorage.getItem(STORAGE_KEYS.THEME) || "light");

  const [route, setRoute] = useState("overview");
  const [tabs, setTabs] = useState({
    users: "users",
    classrooms: "classrooms",
    curriculum: "tree",
    exams: "questions",
    schedules: "exam-schedules",
    insights: "leaderboard",
  });

  const [data, setData] = useState(EMPTY_DATA);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [confirmModal, setConfirmModal] = useState(null);
  const [toasts, setToasts] = useState([]);

  const configRef = useRef(config);
  const sessionRef = useRef(session);
  configRef.current = config;
  sessionRef.current = session;

  const setSession = useCallback((nextSession) => {
    sessionRef.current = nextSession;
    setSessionState(nextSession);
    if (nextSession) localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(nextSession));
    else localStorage.removeItem(STORAGE_KEYS.SESSION);
  }, []);

  const handleSaveConfig = useCallback((partial) => {
    const normalized = {
      authUrl: (partial.authUrl || DEFAULT_CONFIG.authUrl).replace(/\/+$/, ""),
      learningUrl: (partial.learningUrl || DEFAULT_CONFIG.learningUrl).replace(/\/+$/, ""),
      examUrl: (partial.examUrl || DEFAULT_CONFIG.examUrl).replace(/\/+$/, ""),
    };
    configRef.current = normalized;
    setConfig(normalized);
    localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(normalized));
  }, []);

  const api = useMemo(
    () =>
      createApiClient({
        getConfig: () => configRef.current,
        getSession: () => sessionRef.current,
        setSession,
      }),
    [setSession]
  );

  const showToast = useCallback((message, variant = "default") => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const handleCopy = useCallback(
    async (text, label = "Đã sao chép") => {
      try {
        await navigator.clipboard.writeText(text);
        showToast(`${label}: ${text}`, "success");
      } catch {
        showToast(`Mã: ${text}`);
      }
    },
    [showToast]
  );

  const refreshData = useCallback(
    async (silent = false) => {
      if (!sessionRef.current) return;
      if (!silent) {
        setLoading(true);
        setError(null);
      }
      const result = await api.loadAllWorkspaceData();
      setData(result.data);
      setError(result.errors.length > 0 ? result.errors.join(" • ") : null);
      setLoading(false);
    },
    [api]
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
  }, [theme]);

  useEffect(() => {
    if (session) {
      refreshData(false);
    }
  }, [session?.mode, session?.user?.id, refreshData]);

  // Phím tắt "/" tập trung vào ô tìm kiếm
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) {
        const searchEl = document.querySelector("[data-search-input]");
        if (searchEl) {
          e.preventDefault();
          searchEl.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Index Maps O(1) theo chuẩn react-best-practices (js-index-maps)
  const lookups = useMemo(() => {
    const userMap = new Map(data.users.map((u) => [Number(u.id), u]));
    const subjectMap = new Map(data.subjects.map((s) => [Number(s.id), s]));
    const classMap = new Map(data.classrooms.map((c) => [Number(c.id), c]));
    const examMap = new Map(data.mockExams.map((m) => [m.id, m]));

    return {
      userName: (id) => {
        if (id == null) return "—";
        const u = userMap.get(Number(id));
        return u ? `${u.fullName} (@${u.username})` : `User #${id}`;
      },
      userShort: (id) => {
        if (id == null) return "—";
        const u = userMap.get(Number(id));
        return u ? u.fullName : `User #${id}`;
      },
      subjectName: (id) => {
        if (id == null) return "—";
        const s = subjectMap.get(Number(id));
        return s ? `${s.code} — ${s.name}` : `Môn #${id}`;
      },
      subjectCode: (id) => {
        if (id == null) return "—";
        const s = subjectMap.get(Number(id));
        return s ? s.code : `#${id}`;
      },
      classroomName: (id) => {
        if (id == null) return "Công khai (toàn trường)";
        const c = classMap.get(Number(id));
        return c ? c.name : `Lớp #${id}`;
      },
      mockExamTitle: (id) => {
        if (!id) return "—";
        const m = examMap.get(id);
        return m ? m.title : `${String(id).slice(0, 8)}…`;
      },
    };
  }, [data.users, data.subjects, data.classrooms, data.mockExams]);

  const isAdmin = session?.user?.roleName === "ADMIN";
  const isPreview = session?.mode === "preview";

  const navigate = useCallback(
    (nextRoute, nextTab = null) => {
      const target = nextRoute === "users" && !isAdmin ? "overview" : nextRoute;
      setRoute(target);
      if (nextTab) {
        setTabs((prev) => ({ ...prev, [target]: nextTab }));
      }
      setSidebarOpen(false);
    },
    [isAdmin]
  );

  const handleLoginLive = async (usernameOrEmail, password) => {
    await api.loginLive(usernameOrEmail, password);
    setRoute("overview");
  };

  const handleLoginPreview = (role) => {
    api.loginPreview(role);
    setRoute("overview");
  };

  const handleSwitchPreviewRole = () => {
    const nextRole = isAdmin ? "TEACHER" : "ADMIN";
    api.loginPreview(nextRole);
    if (nextRole === "TEACHER" && route === "users") setRoute("overview");
    showToast(`Đã chuyển vai trò xem trước sang ${nextRole}.`);
  };

  const handleLogout = async () => {
    await api.logout();
    setData(EMPTY_DATA);
    setRoute("overview");
  };

  if (!session) {
    return (
      <>
        <LoginView
          config={config}
          onSaveConfig={handleSaveConfig}
          onLoginLive={handleLoginLive}
          onLoginPreview={handleLoginPreview}
        />
        <ToastStack toasts={toasts} />
      </>
    );
  }

  const meta = ROUTE_META[route] || ROUTE_META.overview;
  const pendingCount = data.classroomMembers.filter((m) => m.status === "PENDING").length;
  const ongoingCount = data.examSchedules.filter((s) => s.status === "ONGOING").length;
  const user = session.user;

  const navItem = (key, label, iconName, badge = 0) => (
    <button
      key={key}
      type="button"
      className="nav-item"
      aria-current={route === key ? "page" : undefined}
      onClick={() => navigate(key)}
    >
      <span className="nav-item-left">
        <Icon name={iconName} />
        <span>{label}</span>
      </span>
      {badge > 0 ? <span className="nav-badge">{badge}</span> : null}
    </button>
  );

  const sharedViewProps = {
    data,
    session,
    lookups,
    api,
    onRefresh: () => refreshData(true),
    onNavigate: navigate,
    confirmAction: setConfirmModal,
    showToast,
    onCopy: handleCopy,
  };

  return (
    <div className="app-root">
      <div className="admin-shell">
        <div
          className={`sidebar-overlay ${sidebarOpen ? "is-open" : ""}`}
          onClick={() => setSidebarOpen(false)}
        />

        <aside className={`sidebar ${sidebarOpen ? "is-open" : ""}`} aria-label="Điều hướng chính">
          <div className="sidebar-header">
            <div className="login-brand">
              <span className="brand-mark">LT</span>
              <div>
                <div className="brand-title">LTW3 Admin</div>
                <div className="brand-subtitle">Lớp học &amp; Thi trắc nghiệm</div>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-nav-ghost btn-icon btn-sm mobile-menu-btn"
              onClick={() => setSidebarOpen(false)}
              aria-label="Đóng menu"
            >
              <Icon name="close" size="sm" />
            </button>
          </div>

          <nav className="sidebar-nav">
            <div className="nav-group">
              <div className="nav-group-label">Vận hành</div>
              {navItem("overview", "Tổng quan", "dashboard")}
            </div>

            {isAdmin ? (
              <div className="nav-group">
                <div className="nav-group-label">Quản trị hệ thống</div>
                {navItem("users", "Tài khoản & Vai trò", "users")}
              </div>
            ) : null}

            <div className="nav-group">
              <div className="nav-group-label">Quản lý lớp học</div>
              {navItem("classrooms", "Môn học & Lớp học", "classroom", pendingCount)}
              {navItem("curriculum", "Chương trình & Lịch học", "curriculum")}
            </div>

            <div className="nav-group">
              <div className="nav-group-label">Thi trắc nghiệm &amp; Thống kê</div>
              {navItem("exams", "Câu hỏi & Đề thi", "exam")}
              {navItem("schedules", "Lịch thi & Giám sát", "calendar", ongoingCount)}
              {navItem("insights", "Xếp hạng & Thông báo", "chart")}
            </div>
          </nav>

          <div className="sidebar-footer">
            <div className="user-chip">
              <span className="user-avatar">{getInitials(user.fullName)}</span>
              <div className="user-meta">
                <div className="user-name">{user.fullName}</div>
                <div className="user-role mono">
                  {user.roleName} · @{user.username}
                </div>
              </div>
            </div>
            <button type="button" className="btn btn-nav-ghost btn-sm btn-block" onClick={handleLogout}>
              <Icon name="logout" size="sm" /> Đăng xuất
            </button>
          </div>
        </aside>

        <div className="workspace-column">
          <header className="topbar">
            <div className="topbar-left">
              <button
                type="button"
                className="btn btn-secondary btn-icon btn-sm mobile-menu-btn"
                onClick={() => setSidebarOpen(true)}
                aria-label="Mở menu điều hướng"
              >
                <Icon name="menu" size="sm" />
              </button>
              <nav className="breadcrumb" aria-label="Vị trí hiện tại">
                <span>{meta.group}</span>
                <span>/</span>
                <span className="breadcrumb-current">{meta.label}</span>
              </nav>
            </div>

            <div className="topbar-right">
              <span className={`mode-pill ${isPreview ? "is-preview" : "is-live"}`}>
                <span className="status-dot" />
                <span className="mode-pill-text">{isPreview ? "Xem trước (Seed LTW3)" : "Backend trực tiếp"}</span>
              </span>

              {isPreview ? (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleSwitchPreviewRole}
                  title="Chuyển nhanh vai trò để kiểm tra phân quyền RBAC"
                >
                  Đổi sang {isAdmin ? "TEACHER" : "ADMIN"}
                </button>
              ) : null}

              <button
                type="button"
                className="btn btn-secondary btn-icon btn-sm"
                onClick={async () => {
                  await refreshData(false);
                  showToast("Đã đồng bộ dữ liệu mới nhất.");
                }}
                title="Tải lại dữ liệu"
                aria-label="Tải lại dữ liệu"
              >
                <Icon name="refresh" size="sm" />
              </button>

              <button
                type="button"
                className="btn btn-secondary btn-icon btn-sm"
                onClick={() => setThemeState((t) => (t === "dark" ? "light" : "dark"))}
                title="Chuyển chế độ Sáng / Tối"
                aria-label="Chuyển chế độ giao diện sáng hoặc tối"
              >
                <Icon name={theme === "dark" ? "sun" : "moon"} size="sm" />
              </button>
            </div>
          </header>

          <main className="workspace-content">
            {error ? (
              <div className="alert-banner is-error" role="alert">
                <span>{error}</span>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => refreshData(false)}>
                  Thử lại
                </button>
              </div>
            ) : null}

            <div id="view-body">
              {loading ? (
                <section className="panel">
                  <TableSkeleton cols={6} rows={6} />
                </section>
              ) : route === "overview" ? (
                <OverviewView {...sharedViewProps} />
              ) : route === "users" ? (
                <UsersView {...sharedViewProps} activeTab={tabs.users} onChangeTab={(t) => setTabs((p) => ({ ...p, users: t }))} />
              ) : route === "classrooms" ? (
                <ClassroomsView {...sharedViewProps} activeTab={tabs.classrooms} onChangeTab={(t) => setTabs((p) => ({ ...p, classrooms: t }))} />
              ) : route === "curriculum" ? (
                <CurriculumView {...sharedViewProps} activeTab={tabs.curriculum} onChangeTab={(t) => setTabs((p) => ({ ...p, curriculum: t }))} />
              ) : route === "exams" ? (
                <ExamsView {...sharedViewProps} activeTab={tabs.exams} onChangeTab={(t) => setTabs((p) => ({ ...p, exams: t }))} />
              ) : route === "schedules" ? (
                <SchedulesView {...sharedViewProps} activeTab={tabs.schedules} onChangeTab={(t) => setTabs((p) => ({ ...p, schedules: t }))} />
              ) : (
                <InsightsView {...sharedViewProps} activeTab={tabs.insights} onChangeTab={(t) => setTabs((p) => ({ ...p, insights: t }))} />
              )}
            </div>
          </main>
        </div>
      </div>

      <ConfirmModal modal={confirmModal} onClose={() => setConfirmModal(null)} />
      <ToastStack toasts={toasts} />
    </div>
  );
}
