// Phân hệ 1: Tổng quan vận hành (Operate Mode — dải chỉ số 1 hàng, hàng đợi duyệt nhanh, lịch thi & lượt nộp bài gần đây)

import { apiCall } from "../api.js";
import {
  store,
  lookupUserShort,
  lookupClassroomName,
  lookupMockExamTitle,
  lookupSubjectCode,
} from "../store.js";
import {
  escapeHtml,
  formatDateTime,
  formatDuration,
  icon,
  renderEmptyState,
  showToast,
  statusBadge,
} from "../ui.js";

export function renderOverviewView(container, ctx) {
  const { classrooms, classroomMembers, examSchedules, examAttempts, questions, mockExams } = store.data;

  const activeClassrooms = classrooms.filter((c) => c.isActive !== false).length;
  const pendingMembers = classroomMembers.filter((m) => m.status === "PENDING");
  const ongoingExams = examSchedules.filter((s) => s.status === "ONGOING");
  const submittedAttempts = examAttempts.filter((a) => a.status === "SUBMITTED");
  const avgScore = submittedAttempts.length
    ? (
        submittedAttempts.reduce((sum, a) => sum + Number(a.score || 0), 0) /
        submittedAttempts.length
      ).toFixed(2)
    : "—";

  const recentAttempts = [...examAttempts]
    .sort((a, b) => String(b.startedAt || "").localeCompare(String(a.startedAt || "")))
    .slice(0, 6);

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Tổng quan vận hành</h1>
        <p class="page-desc">
          Theo dõi nhanh trạng thái lớp học, yêu cầu chờ duyệt và kỳ thi đang diễn ra trên 3 service LTW3.
        </p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-secondary" data-jump-route="exams">
          ${icon("exam", "icon-sm")} Ngân hàng đề (${questions.length} câu · ${mockExams.length} đề)
        </button>
        <button type="button" class="btn btn-primary" data-jump-route="classrooms">
          ${icon("plus", "icon-sm")} Quản lý lớp học
        </button>
      </div>
    </div>

    <section class="metric-strip" aria-label="Chỉ số vận hành nhanh">
      <button type="button" class="metric-cell" data-jump-route="classrooms">
        <span class="metric-label">Lớp học đang mở</span>
        <span class="metric-value">${activeClassrooms}</span>
        <span class="metric-sub">Tổng ${classrooms.length} lớp · ${classroomMembers.filter((m) => m.status === "APPROVED").length} sinh viên đã duyệt</span>
      </button>

      <button type="button" class="metric-cell" data-jump-route="classrooms" data-jump-tab="members">
        <span class="metric-label">
          <span>Yêu cầu vào lớp</span>
          ${pendingMembers.length > 0 ? statusBadge("PENDING") : ""}
        </span>
        <span class="metric-value">${pendingMembers.length}</span>
        <span class="metric-sub">${pendingMembers.length > 0 ? "Cần giảng viên xét duyệt" : "Không có yêu cầu tồn đọng"}</span>
      </button>

      <button type="button" class="metric-cell" data-jump-route="schedules">
        <span class="metric-label">
          <span>Lịch thi đang mở</span>
          ${ongoingExams.length > 0 ? statusBadge("ONGOING") : ""}
        </span>
        <span class="metric-value">${ongoingExams.length}</span>
        <span class="metric-sub">${examSchedules.filter((s) => s.status === "SCHEDULED").length} lịch sắp mở · ${examAttempts.filter((a) => a.status === "IN_PROGRESS").length} thí sinh đang thi</span>
      </button>

      <button type="button" class="metric-cell" data-jump-route="schedules" data-jump-tab="attempts">
        <span class="metric-label">Điểm trung bình bài nộp</span>
        <span class="metric-value">${avgScore}</span>
        <span class="metric-sub">${submittedAttempts.length} lượt đã nộp / ${examAttempts.length} tổng lượt thi</span>
      </button>
    </section>

    <div class="split-grid">
      <section class="panel">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Hàng đợi duyệt vào lớp</h2>
            <p class="panel-subtitle">Xét duyệt nhanh yêu cầu tham gia lớp trạng thái PENDING</p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" data-jump-route="classrooms" data-jump-tab="members">
            Xem tất cả
          </button>
        </div>

        ${
          pendingMembers.length === 0
            ? renderEmptyState({
                title: "Không còn yêu cầu chờ duyệt",
                description: "Mọi yêu cầu tham gia lớp của sinh viên đã được xử lý.",
              })
            : `<div class="queue-list">
                ${pendingMembers
                  .map(
                    (m) => `
                  <div class="queue-row">
                    <div>
                      <div class="cell-primary">${escapeHtml(lookupUserShort(m.studentId))}</div>
                      <div class="cell-secondary">
                        Xin vào <strong>${escapeHtml(lookupClassroomName(m.classroomId))}</strong> · ${formatDateTime(m.joinedAt)}
                      </div>
                    </div>
                    <div class="row-actions">
                      <button type="button" class="btn btn-success-soft btn-sm" data-quick-status="APPROVED" data-member-id="${m.id}">
                        ${icon("check", "icon-sm")} Duyệt vào lớp
                      </button>
                      <button type="button" class="btn btn-danger-soft btn-sm" data-quick-status="BLOCKED" data-member-id="${m.id}">
                        Chặn
                      </button>
                    </div>
                  </div>
                `
                  )
                  .join("")}
              </div>`
        }
      </section>

      <section class="panel">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Lịch thi đang mở &amp; sắp tới</h2>
            <p class="panel-subtitle">Giám sát khung giờ mở phòng thi trực tuyến</p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" data-jump-route="schedules">
            Quản lý lịch thi
          </button>
        </div>

        ${
          examSchedules.length === 0
            ? renderEmptyState({
                title: "Chưa có lịch thi nào",
                description: "Tạo lịch thi mới từ ngân hàng đề thi mẫu để mở ca thi.",
              })
            : `<div class="queue-list">
                ${examSchedules
                  .slice(0, 4)
                  .map(
                    (sch) => `
                  <div class="queue-row">
                    <div>
                      <div class="cell-primary">${escapeHtml(sch.title)}</div>
                      <div class="cell-secondary tabular">
                        ${escapeHtml(lookupSubjectCode(sch.subjectId))} · ${escapeHtml(lookupClassroomName(sch.classroomId))} · ${formatDateTime(sch.startAt)} → ${formatDateTime(sch.endAt)}
                      </div>
                    </div>
                    ${statusBadge(sch.status)}
                  </div>
                `
                  )
                  .join("")}
              </div>`
        }
      </section>
    </div>

    <section class="panel">
      <div class="panel-header">
        <div>
          <h2 class="panel-title">Lượt thi gần đây</h2>
          <p class="panel-subtitle">Theo dõi trạng thái làm bài và kết quả chấm điểm tự động</p>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" data-jump-route="schedules" data-jump-tab="attempts">
          Mở danh sách lượt thi
        </button>
      </div>
      ${
        recentAttempts.length === 0
          ? renderEmptyState({
              title: "Chưa có lượt thi nào",
              description: "Lượt làm bài của sinh viên sẽ hiển thị tại đây ngay khi bắt đầu.",
            })
          : `<div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Sinh viên</th>
                    <th>Đề thi</th>
                    <th>Chế độ</th>
                    <th>Trạng thái</th>
                    <th class="col-num">Câu đúng</th>
                    <th class="col-num">Điểm</th>
                    <th class="col-num">Thời gian</th>
                  </tr>
                </thead>
                <tbody>
                  ${recentAttempts
                    .map(
                      (a) => `
                    <tr>
                      <td class="cell-primary">${escapeHtml(lookupUserShort(a.studentId))}</td>
                      <td>${escapeHtml(lookupMockExamTitle(a.mockExamId))}</td>
                      <td>${statusBadge(a.mode)}</td>
                      <td>${statusBadge(a.status)}</td>
                      <td class="col-num">${a.totalCorrect ?? 0}/${a.totalQuestions ?? 0}</td>
                      <td class="col-num mono"><strong>${Number(a.score ?? 0).toFixed(2)}</strong></td>
                      <td class="col-num">${formatDuration(a.durationSeconds)}</td>
                    </tr>
                  `
                    )
                    .join("")}
                </tbody>
              </table>
            </div>`
      }
    </section>
  `;

  container.querySelectorAll("[data-jump-route]").forEach((el) => {
    el.addEventListener("click", () => {
      const targetRoute = el.dataset.jumpRoute;
      const targetTab = el.dataset.jumpTab;
      if (targetTab && store.tabs[targetRoute] !== undefined) {
        store.tabs[targetRoute] = targetTab;
      }
      ctx.navigate(targetRoute);
    });
  });

  container.querySelectorAll("[data-quick-status]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const memberId = btn.dataset.memberId;
      const status = btn.dataset.quickStatus;
      btn.disabled = true;
      try {
        await apiCall("learning", `/api/classroom-members/${memberId}/status`, {
          method: "PATCH",
          body: { status },
        });
        showToast(
          status === "APPROVED" ? "Đã duyệt sinh viên vào lớp." : "Đã chặn thành viên khỏi lớp.",
          "success"
        );
        await ctx.refresh();
      } catch (err) {
        showToast(err.message, "error");
        btn.disabled = false;
      }
    });
  });
}
