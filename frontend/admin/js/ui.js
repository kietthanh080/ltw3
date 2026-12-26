// Thành phần UI dùng chung theo chuẩn Impeccable (Operate Mode)
// An toàn XSS (escapeHtml), đầy đủ trạng thái, bàn phím và badge ngữ nghĩa LTW3.

export function escapeHtml(str) {
  if (str == null) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function stripHtml(html) {
  if (!html) return "";
  return String(html).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

export function formatDateTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return escapeHtml(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatDateOnly(iso) {
  if (!iso) return "—";
  const parts = String(iso).slice(0, 10).split("-");
  if (parts.length !== 3) return escapeHtml(iso);
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatDuration(seconds) {
  const s = Number(seconds || 0);
  if (s <= 0) return "—";
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}p ${String(rem).padStart(2, "0")}s`;
}

export function toInputDateTime(iso) {
  if (!iso) return "";
  return String(iso).slice(0, 16);
}

export function getInitials(name) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// Bộ SVG icon mảnh 1.75px đồng nhất (không phụ thuộc CDN icon)
const ICONS = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  classroom: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  curriculum: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
  exam: '<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="m9 14 2 2 4-4"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
  chart: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
  search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  refresh: '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
  menu: '<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>',
  close: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
  trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
  bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
};

export function icon(name, sizeClass = "") {
  const path = ICONS[name] || "";
  return `<svg class="icon ${sizeClass}" viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
}

// Ánh xạ trạng thái LTW3 -> Badge ngữ nghĩa theo references/ltw3-theme-tokens.md
const STATUS_MAP = {
  // classroom_members.status
  APPROVED: { cls: "badge-success", label: "Đã duyệt" },
  PENDING: { cls: "badge-warning", label: "Chờ duyệt" },
  BLOCKED: { cls: "badge-danger", label: "Đã chặn" },
  // class_schedules.status
  LIVE: { cls: "badge-info", label: "Đang học" },
  UPCOMING: { cls: "badge-warning", label: "Sắp diễn ra" },
  COMPLETED: { cls: "badge-success", label: "Hoàn thành" },
  CANCELLED: { cls: "badge-danger", label: "Đã hủy" },
  // exam_schedules.status
  ONGOING: { cls: "badge-info", label: "Đang mở thi" },
  SCHEDULED: { cls: "badge-warning", label: "Đã lên lịch" },
  CLOSED: { cls: "badge-neutral", label: "Đã đóng" },
  // exam_attempts.status
  IN_PROGRESS: { cls: "badge-info", label: "Đang làm bài" },
  SUBMITTED: { cls: "badge-success", label: "Đã nộp" },
  EXPIRED: { cls: "badge-danger", label: "Hết giờ" },
  // questions.difficulty
  EASY: { cls: "badge-success", label: "Dễ" },
  MEDIUM: { cls: "badge-info", label: "Trung bình" },
  HARD: { cls: "badge-warning", label: "Khó" },
  VERY_HARD: { cls: "badge-danger", label: "Rất khó" },
  // questions.type
  SINGLE_CHOICE: { cls: "badge-neutral", label: "Một đáp án" },
  MULTIPLE_CHOICE: { cls: "badge-brand", label: "Nhiều đáp án" },
  FILL_BLANK: { cls: "badge-info", label: "Điền khuyết" },
  // mock_exams.examType
  PRACTICE: { cls: "badge-info", label: "Ôn tập" },
  SIMULATION: { cls: "badge-brand", label: "Thi thử" },
  // roles
  ADMIN: { cls: "badge-brand", label: "ADMIN" },
  TEACHER: { cls: "badge-info", label: "TEACHER" },
  STUDENT: { cls: "badge-neutral", label: "STUDENT" },
  // notifications.type
  SCHEDULE: { cls: "badge-info", label: "Lịch thi" },
  ASSIGNMENT: { cls: "badge-warning", label: "Bài tập" },
  EXAM_RESULT: { cls: "badge-success", label: "Kết quả thi" },
  SYSTEM: { cls: "badge-neutral", label: "Hệ thống" },
};

export function statusBadge(value, customLabel = null) {
  const entry = STATUS_MAP[value] || { cls: "badge-neutral", label: value || "—" };
  return `<span class="badge ${entry.cls}">${escapeHtml(customLabel || entry.label)}</span>`;
}

export function progressBar(percent, semantic = false) {
  const num = Math.max(0, Math.min(100, Number(percent || 0)));
  let fillClass = "";
  if (semantic) {
    fillClass = num >= 80 ? "is-high" : num >= 50 ? "is-mid" : "is-low";
  }
  return `
    <div class="progress-wrap">
      <div class="progress-track">
        <div class="progress-fill ${fillClass}" style="width: ${num}%"></div>
      </div>
      <span class="progress-label">${num.toFixed(0)}%</span>
    </div>
  `;
}

export function renderTableSkeleton(cols = 5, rows = 5) {
  const cells = Array.from({ length: cols }, (_, i) =>
    `<td><div class="skeleton-line" style="width: ${i === 0 ? "70%" : "55%"}"></div></td>`
  ).join("");
  const body = Array.from({ length: rows }, () => `<tr>${cells}</tr>`).join("");
  return `<div class="table-wrap"><table class="data-table"><tbody>${body}</tbody></table></div>`;
}

export function renderEmptyState({ title, description, actionHtml = "" }) {
  return `
    <div class="empty-state">
      <h3>${escapeHtml(title)}</h3>
      <p>${escapeHtml(description)}</p>
      ${actionHtml ? `<div style="margin-top: 8px">${actionHtml}</div>` : ""}
    </div>
  `;
}

// === Toast Notifications ===
export function showToast(message, variant = "default") {
  const root = document.getElementById("toast-root");
  if (!root) return;
  const el = document.createElement("div");
  el.className = `toast ${variant === "error" ? "is-error" : variant === "success" ? "is-success" : ""}`;
  el.innerHTML = `<span>${escapeHtml(message)}</span>`;
  root.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 3400);
}

// === Slide-Over Drawer ===
let activeDrawerClose = null;

export function closeDrawer() {
  const root = document.getElementById("drawer-root");
  if (root) root.innerHTML = "";
  activeDrawerClose = null;
}

export function openDrawer({ title, subtitle = "", bodyHtml, footerHtml = "", onMount = null }) {
  const root = document.getElementById("drawer-root");
  if (!root) return;
  root.innerHTML = `
    <div class="drawer-backdrop" data-drawer-backdrop>
      <div class="drawer-panel" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
        <div class="drawer-header">
          <div>
            <h3>${escapeHtml(title)}</h3>
            ${subtitle ? `<p>${escapeHtml(subtitle)}</p>` : ""}
          </div>
          <button type="button" class="btn btn-ghost btn-icon btn-sm" data-drawer-close aria-label="Đóng bảng chi tiết">
            ${icon("close")}
          </button>
        </div>
        <div class="drawer-body">${bodyHtml}</div>
        ${footerHtml ? `<div class="drawer-footer">${footerHtml}</div>` : ""}
      </div>
    </div>
  `;

  activeDrawerClose = closeDrawer;
  root.querySelector("[data-drawer-close]")?.addEventListener("click", closeDrawer);
  root.querySelector("[data-drawer-backdrop]")?.addEventListener("click", (e) => {
    if (e.target.hasAttribute("data-drawer-backdrop")) closeDrawer();
  });

  if (onMount) onMount(root);
  const firstInput = root.querySelector("input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button");
  firstInput?.focus();
}

// === Confirmation Modal ===
let activeModalClose = null;

export function closeModal() {
  const root = document.getElementById("modal-root");
  if (root) root.innerHTML = "";
  activeModalClose = null;
}

export function confirmAction({
  title,
  message,
  confirmLabel = "Xóa dữ liệu",
  danger = true,
  onConfirm,
}) {
  const root = document.getElementById("modal-root");
  if (!root) return;
  root.innerHTML = `
    <div class="modal-backdrop" data-modal-backdrop>
      <div class="modal-dialog" role="alertdialog" aria-modal="true" aria-label="${escapeHtml(title)}">
        <div class="modal-body">
          <h3>${escapeHtml(title)}</h3>
          <p>${escapeHtml(message)}</p>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-modal-cancel>Hủy</button>
          <button type="button" class="btn ${danger ? "btn-danger" : "btn-primary"}" data-modal-confirm>
            ${escapeHtml(confirmLabel)}
          </button>
        </div>
      </div>
    </div>
  `;

  activeModalClose = closeModal;
  const confirmBtn = root.querySelector("[data-modal-confirm]");
  root.querySelector("[data-modal-cancel]")?.addEventListener("click", closeModal);
  root.querySelector("[data-modal-backdrop]")?.addEventListener("click", (e) => {
    if (e.target.hasAttribute("data-modal-backdrop")) closeModal();
  });

  confirmBtn?.addEventListener("click", async () => {
    confirmBtn.disabled = true;
    confirmBtn.textContent = "Đang xử lý...";
    try {
      await onConfirm();
      closeModal();
    } catch (err) {
      confirmBtn.disabled = false;
      confirmBtn.textContent = confirmLabel;
      showToast(err?.message || "Thao tác thất bại.", "error");
    }
  });
  confirmBtn?.focus();
}

// Đóng Modal/Drawer bằng phím Escape và tìm kiếm nhanh bằng phím "/"
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (activeModalClose) {
      activeModalClose();
      return;
    }
    if (activeDrawerClose) {
      activeDrawerClose();
    }
  }
  if (
    e.key === "/" &&
    !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)
  ) {
    const searchEl = document.querySelector("[data-search-input]");
    if (searchEl) {
      e.preventDefault();
      searchEl.focus();
    }
  }
});

export async function copyToClipboard(text, label = "Đã sao chép") {
  try {
    await navigator.clipboard.writeText(text);
    showToast(`${label}: ${text}`, "success");
  } catch {
    showToast(`Mã: ${text}`);
  }
}
