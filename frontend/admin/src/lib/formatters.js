// Các hàm tiện ích định dạng ngày giờ, chuỗi và ánh xạ trạng thái LTW3

const HTML_TAG_RE = /<[^>]+>/g;
const MULTI_SPACE_RE = /\s+/g;

export function stripHtml(html) {
  if (!html) return "";
  return String(html).replace(HTML_TAG_RE, " ").replace(MULTI_SPACE_RE, " ").trim();
}

export function formatDateTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatDateOnly(iso) {
  if (!iso) return "—";
  const parts = String(iso).slice(0, 10).split("-");
  if (parts.length !== 3) return String(iso);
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

export function parseQuestionOptions(raw) {
  try {
    const parsed = JSON.parse(raw || "[]");
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // Fallback sang 4 lựa chọn mặc định
  }
  return [
    { key: "A", text: "", correct: true },
    { key: "B", text: "", correct: false },
    { key: "C", text: "", correct: false },
    { key: "D", text: "", correct: false },
  ];
}

export const STATUS_MAP = {
  APPROVED: { cls: "badge-success", label: "Đã duyệt" },
  PENDING: { cls: "badge-warning", label: "Chờ duyệt" },
  BLOCKED: { cls: "badge-danger", label: "Đã chặn" },
  LIVE: { cls: "badge-info", label: "Đang học" },
  UPCOMING: { cls: "badge-warning", label: "Sắp diễn ra" },
  COMPLETED: { cls: "badge-success", label: "Hoàn thành" },
  CANCELLED: { cls: "badge-danger", label: "Đã hủy" },
  ONGOING: { cls: "badge-info", label: "Đang mở thi" },
  SCHEDULED: { cls: "badge-warning", label: "Đã lên lịch" },
  CLOSED: { cls: "badge-neutral", label: "Đã đóng" },
  IN_PROGRESS: { cls: "badge-info", label: "Đang làm bài" },
  SUBMITTED: { cls: "badge-success", label: "Đã nộp" },
  EXPIRED: { cls: "badge-danger", label: "Hết giờ" },
  EASY: { cls: "badge-success", label: "Dễ" },
  MEDIUM: { cls: "badge-info", label: "Trung bình" },
  HARD: { cls: "badge-warning", label: "Khó" },
  VERY_HARD: { cls: "badge-danger", label: "Rất khó" },
  SINGLE_CHOICE: { cls: "badge-neutral", label: "Một đáp án" },
  MULTIPLE_CHOICE: { cls: "badge-brand", label: "Nhiều đáp án" },
  FILL_BLANK: { cls: "badge-info", label: "Điền khuyết" },
  PRACTICE: { cls: "badge-info", label: "Ôn tập" },
  SIMULATION: { cls: "badge-brand", label: "Thi thử" },
  ADMIN: { cls: "badge-brand", label: "ADMIN" },
  TEACHER: { cls: "badge-info", label: "TEACHER" },
  STUDENT: { cls: "badge-neutral", label: "STUDENT" },
  SCHEDULE: { cls: "badge-info", label: "Lịch thi" },
  ASSIGNMENT: { cls: "badge-warning", label: "Bài tập" },
  EXAM_RESULT: { cls: "badge-success", label: "Kết quả thi" },
  SYSTEM: { cls: "badge-neutral", label: "Hệ thống" },
};
