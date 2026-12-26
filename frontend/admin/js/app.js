// Bộ điều phối chính của Cổng Quản Trị LTW3 (Sidebar phân quyền ADMIN/TEACHER, Topbar, Routing & Đồng bộ API)

import { loadAllWorkspaceData, loginPreview, logoutCurrentSession } from "./api.js";
import {
  store,
  setTheme,
  isAdmin,
  isPreviewMode,
  resetFilters,
} from "./store.js";
import {
  escapeHtml,
  getInitials,
  icon,
  renderTableSkeleton,
  showToast,
} from "./ui.js";
import { renderLoginView } from "./views/login.js";
import { renderOverviewView } from "./views/overview.js";
import { renderUsersView } from "./views/users.js";
import { renderClassroomsView } from "./views/classrooms.js";
import { renderCurriculumView } from "./views/curriculum.js";
import { renderExamsView } from "./views/exams.js";
import { renderSchedulesView } from "./views/schedules.js";
import { renderInsightsView } from "./views/insights.js";

const ROUTE_META = {
  overview: { group: "Vận hành", label: "Tổng quan vận hành" },
  users: { group: "Quản trị hệ thống", label: "Tài khoản & Vai trò" },
  classrooms: { group: "Quản lý lớp học", label: "Môn học & Lớp học" },
  curriculum: { group: "Quản lý lớp học", label: "Chương trình & Lịch học" },
  exams: { group: "Thi trắc nghiệm & Thống kê", label: "Ngân hàng câu hỏi & Đề thi" },
  schedules: { group: "Thi trắc nghiệm & Thống kê", label: "Lịch thi & Giám sát" },
  insights: { group: "Thi trắc nghiệm & Thống kê", label: "Xếp hạng & Thông báo" },
};

const ctx = {
  navigate(route) {
    if (route === "users" && !isAdmin()) {
      store.route = "overview";
    } else {
      store.route = route;
    }
    store.sidebarOpen = false;
    resetFilters();
    renderApp();
  },
  render() {
    renderApp();
  },
  async refresh() {
    await fetchWorkspaceAndRender(true);
  },
};

async function fetchWorkspaceAndRender(silent = false) {
  if (!silent) {
    store.loading = true;
    store.error = null;
    renderApp();
  }
  const errors = await loadAllWorkspaceData();
  store.loading = false;
  store.error = errors.length > 0 ? errors.join(" • ") : null;
  renderApp();
}

function renderSidebar() {
  const user = store.session.user;
  const pendingCount = store.data.classroomMembers.filter((m) => m.status === "PENDING").length;
  const ongoingCount = store.data.examSchedules.filter((s) => s.status === "ONGOING").length;

  const navItem = (route, label, iconName, badge = 0) => `
    <button
      type="button"
      class="nav-item"
      data-nav="${route}"
      aria-current="${store.route === route ? "page" : "false"}"
    >
      <span class="nav-item-left">
        ${icon(iconName)}
        <span>${escapeHtml(label)}</span>
      </span>
      ${badge > 0 ? `<span class="nav-badge">${badge}</span>` : ""}
    </button>
  `;

  return `
    <div class="sidebar-overlay ${store.sidebarOpen ? "is-open" : ""}" data-close-sidebar></div>
    <aside class="sidebar ${store.sidebarOpen ? "is-open" : ""}" aria-label="Điều hướng chính">
      <div class="sidebar-header">
        <div class="login-brand">
          <span class="brand-mark">LT</span>
          <div>
            <div class="brand-title">LTW3 Admin</div>
            <div class="brand-subtitle">Lớp học &amp; Thi trắc nghiệm</div>
          </div>
        </div>
        <button type="button" class="btn btn-nav-ghost btn-icon btn-sm mobile-menu-btn" data-close-sidebar aria-label="Đóng menu">
          ${icon("close", "icon-sm")}
        </button>
      </div>

      <nav class="sidebar-nav">
        <div class="nav-group">
          <div class="nav-group-label">Vận hành</div>
          ${navItem("overview", "Tổng quan", "dashboard")}
        </div>

        ${
          isAdmin()
            ? `<div class="nav-group">
                <div class="nav-group-label">Quản trị hệ thống</div>
                ${navItem("users", "Tài khoản & Vai trò", "users")}
              </div>`
            : ""
        }

        <div class="nav-group">
          <div class="nav-group-label">Quản lý lớp học</div>
          ${navItem("classrooms", "Môn học & Lớp học", "classroom", pendingCount)}
          ${navItem("curriculum", "Chương trình & Lịch học", "curriculum")}
        </div>

        <div class="nav-group">
          <div class="nav-group-label">Thi trắc nghiệm &amp; Thống kê</div>
          ${navItem("exams", "Câu hỏi & Đề thi", "exam")}
          ${navItem("schedules", "Lịch thi & Giám sát", "calendar", ongoingCount)}
          ${navItem("insights", "Xếp hạng & Thông báo", "chart")}
        </div>
      </nav>

      <div class="sidebar-footer">
        <div class="user-chip">
          <span class="user-avatar">${escapeHtml(getInitials(user.fullName))}</span>
          <div class="user-meta">
            <div class="user-name">${escapeHtml(user.fullName)}</div>
            <div class="user-role mono">${escapeHtml(user.roleName)} · @${escapeHtml(user.username)}</div>
          </div>
        </div>
        <button type="button" class="btn btn-nav-ghost btn-sm btn-block" data-logout>
          ${icon("logout", "icon-sm")} Đăng xuất
        </button>
      </div>
    </aside>
  `;
}

function renderApp() {
  if (!store.session) {
    renderLoginView(async () => {
      store.route = "overview";
      await fetchWorkspaceAndRender(false);
    });
    return;
  }

  const meta = ROUTE_META[store.route] || ROUTE_META.overview;
  const preview = isPreviewMode();
  const root = document.getElementById("app");

  root.innerHTML = `
    <div class="admin-shell">
      ${renderSidebar()}
      <div class="workspace-column">
        <header class="topbar">
          <div class="topbar-left">
            <button type="button" class="btn btn-secondary btn-icon btn-sm mobile-menu-btn" data-open-sidebar aria-label="Mở menu điều hướng">
              ${icon("menu", "icon-sm")}
            </button>
            <nav class="breadcrumb" aria-label="Vị trí hiện tại">
              <span>${escapeHtml(meta.group)}</span>
              <span>/</span>
              <span class="breadcrumb-current">${escapeHtml(meta.label)}</span>
            </nav>
          </div>

          <div class="topbar-right">
            <span class="mode-pill ${preview ? "is-preview" : "is-live"}">
              <span class="status-dot"></span>
              <span class="mode-pill-text">${preview ? "Xem trước (Seed LTW3)" : "Backend trực tiếp"}</span>
            </span>

            ${
              preview
                ? `<button type="button" class="btn btn-secondary btn-sm" data-switch-preview-role title="Chuyển nhanh vai trò để kiểm tra phân quyền RBAC">
                    Đổi sang ${isAdmin() ? "TEACHER" : "ADMIN"}
                  </button>`
                : ""
            }

            <button type="button" class="btn btn-secondary btn-icon btn-sm" data-reload-all title="Tải lại dữ liệu" aria-label="Tải lại dữ liệu">
              ${icon("refresh", "icon-sm")}
            </button>

            <button type="button" class="btn btn-secondary btn-icon btn-sm" data-toggle-theme title="Chuyển chế độ Sáng / Tối" aria-label="Chuyển chế độ giao diện sáng hoặc tối">
              ${icon(store.theme === "dark" ? "sun" : "moon", "icon-sm")}
            </button>
          </div>
        </header>

        <main class="workspace-content" id="view-root">
          ${
            store.error
              ? `<div class="alert-banner is-error" role="alert">
                  <span>${escapeHtml(store.error)}</span>
                  <button type="button" class="btn btn-secondary btn-sm" data-reload-all>Thử lại</button>
                </div>`
              : ""
          }
          <div id="view-body"></div>
        </main>
      </div>
    </div>
  `;

  // Gắn sự kiện shell
  root.querySelectorAll("[data-nav]").forEach((btn) =>
    btn.addEventListener("click", () => ctx.navigate(btn.dataset.nav))
  );
  root.querySelector("[data-open-sidebar]")?.addEventListener("click", () => {
    store.sidebarOpen = true;
    renderApp();
  });
  root.querySelectorAll("[data-close-sidebar]").forEach((el) =>
    el.addEventListener("click", () => {
      store.sidebarOpen = false;
      renderApp();
    })
  );
  root.querySelectorAll("[data-reload-all]").forEach((btn) =>
    btn.addEventListener("click", async () => {
      await fetchWorkspaceAndRender(false);
      showToast("Đã đồng bộ dữ liệu mới nhất.");
    })
  );
  root.querySelector("[data-toggle-theme]")?.addEventListener("click", () => {
    setTheme(store.theme === "dark" ? "light" : "dark");
    renderApp();
  });
  root.querySelector("[data-switch-preview-role]")?.addEventListener("click", async () => {
    const nextRole = isAdmin() ? "TEACHER" : "ADMIN";
    loginPreview(nextRole);
    if (nextRole === "TEACHER" && store.route === "users") {
      store.route = "overview";
    }
    showToast(`Đã chuyển vai trò xem trước sang ${nextRole}.`);
    await fetchWorkspaceAndRender(true);
  });
  root.querySelector("[data-logout]")?.addEventListener("click", async () => {
    await logoutCurrentSession();
    renderApp();
  });

  // Render thân màn hình hiện tại
  const viewBody = document.getElementById("view-body");
  if (store.loading) {
    viewBody.innerHTML = `<section class="panel">${renderTableSkeleton(6, 6)}</section>`;
    return;
  }

  switch (store.route) {
    case "overview":
      renderOverviewView(viewBody, ctx);
      break;
    case "users":
      renderUsersView(viewBody, ctx);
      break;
    case "classrooms":
      renderClassroomsView(viewBody, ctx);
      break;
    case "curriculum":
      renderCurriculumView(viewBody, ctx);
      break;
    case "exams":
      renderExamsView(viewBody, ctx);
      break;
    case "schedules":
      renderSchedulesView(viewBody, ctx);
      break;
    case "insights":
      renderInsightsView(viewBody, ctx);
      break;
    default:
      renderOverviewView(viewBody, ctx);
  }
}

// Khởi chạy ứng dụng
setTheme(store.theme);
if (store.session) {
  fetchWorkspaceAndRender(false);
} else {
  renderApp();
}
