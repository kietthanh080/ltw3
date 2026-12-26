// Phân hệ 7: Bảng xếp hạng, Thống kê chuyên đề & Thông báo (exam-service:8083)

import { apiCall } from "../api.js";
import {
  store,
  lookupMockExamTitle,
  lookupSubjectCode,
  lookupUserShort,
} from "../store.js";
import {
  closeDrawer,
  confirmAction,
  escapeHtml,
  formatDateTime,
  icon,
  openDrawer,
  progressBar,
  renderEmptyState,
  showToast,
  statusBadge,
} from "../ui.js";

export function renderInsightsView(container, ctx) {
  const activeTab = store.tabs.insights || "leaderboard";
  const { leaderboard, topicStats, notifications } = store.data;
  const unreadNotifs = notifications.filter((n) => !n.isRead).length;

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Xếp hạng, Thống kê &amp; Thông báo</h1>
        <p class="page-desc">Đánh giá năng lực sinh viên theo từng chuyên đề, bảng xếp hạng điểm cao và gửi thông báo lớp học, lịch thi.</p>
      </div>
      <div class="page-actions">
        ${
          activeTab === "notifications"
            ? `<button type="button" class="btn btn-secondary" data-read-all>Đánh dấu đã đọc hết</button>
               <button type="button" class="btn btn-primary" data-create-notif>${icon("plus", "icon-sm")} Gửi thông báo</button>`
            : ""
        }
      </div>
    </div>

    <div class="tab-bar" role="tablist">
      <button type="button" class="tab-btn" role="tab" aria-selected="${activeTab === "leaderboard"}" data-tab="leaderboard">
        Bảng xếp hạng <span class="tab-count">${leaderboard.length}</span>
      </button>
      <button type="button" class="tab-btn" role="tab" aria-selected="${activeTab === "topic-stats"}" data-tab="topic-stats">
        Thống kê chuyên đề <span class="tab-count">${topicStats.length}</span>
      </button>
      <button type="button" class="tab-btn" role="tab" aria-selected="${activeTab === "notifications"}" data-tab="notifications">
        Thông báo <span class="tab-count">${notifications.length}${unreadNotifs ? ` · ${unreadNotifs} mới` : ""}</span>
      </button>
    </div>

    <div id="insights-tab-panel"></div>
  `;

  container.querySelectorAll("[data-tab]").forEach((btn) =>
    btn.addEventListener("click", () => {
      store.tabs.insights = btn.dataset.tab;
      ctx.render();
    })
  );

  container.querySelector("[data-create-notif]")?.addEventListener("click", () => openNotificationDrawer(ctx));
  container.querySelector("[data-read-all]")?.addEventListener("click", async () => {
    try {
      await apiCall("exam", "/api/notifications/read-all", { method: "PATCH" });
      showToast("Đã đánh dấu đọc toàn bộ thông báo của bạn.", "success");
      await ctx.refresh();
    } catch (err) {
      showToast(err.message, "error");
    }
  });

  const panel = document.getElementById("insights-tab-panel");
  if (activeTab === "leaderboard") renderLeaderboardTab(panel);
  else if (activeTab === "topic-stats") renderTopicStatsTab(panel);
  else renderNotificationsTab(panel, ctx);
}

function renderLeaderboardTab(panel) {
  const { leaderboard, mockExams } = store.data;
  const list = leaderboard
    .filter((l) => !store.filters.mockExamId || l.mockExamId === store.filters.mockExamId)
    .sort((a, b) => Number(b.bestScore || 0) - Number(a.bestScore || 0));

  panel.innerHTML = `
    <section class="panel">
      <div class="table-toolbar">
        <div class="toolbar-filters">
          <select class="select filter-select" data-f-exam aria-label="Lọc theo đề thi">
            <option value="">Tất cả đề thi mẫu</option>
            ${mockExams.map((m) => `<option value="${escapeHtml(m.id)}" ${store.filters.mockExamId === m.id ? "selected" : ""}>${escapeHtml(m.title)}</option>`).join("")}
          </select>
        </div>
      </div>

      ${
        list.length === 0
          ? renderEmptyState({ title: "Chưa có dữ liệu xếp hạng", description: "Điểm cao nhất sẽ tự động cập nhật sau khi sinh viên nộp bài." })
          : `<div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th class="col-num" style="width:68px">Hạng</th>
                    <th>Sinh viên</th>
                    <th>Đề thi</th>
                    <th class="col-num">Điểm cao nhất</th>
                    <th>Cập nhật lúc</th>
                  </tr>
                </thead>
                <tbody>
                  ${list
                    .map(
                      (row, idx) => `
                    <tr>
                      <td class="col-num mono"><strong>#${idx + 1}</strong></td>
                      <td class="cell-primary">${escapeHtml(lookupUserShort(row.studentId))}</td>
                      <td>${escapeHtml(lookupMockExamTitle(row.mockExamId))}</td>
                      <td class="col-num mono"><strong>${Number(row.bestScore ?? 0).toFixed(2)}</strong></td>
                      <td class="tabular">${formatDateTime(row.updatedAt)}</td>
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

  panel.querySelector("[data-f-exam]")?.addEventListener("change", (e) => {
    store.filters.mockExamId = e.target.value;
    renderLeaderboardTab(panel);
  });
}

function renderTopicStatsTab(panel) {
  const { topicStats, subjects } = store.data;
  const list = topicStats.filter(
    (s) => !store.filters.subjectId || String(s.subjectId) === store.filters.subjectId
  );

  panel.innerHTML = `
    <section class="panel">
      <div class="table-toolbar">
        <div class="toolbar-filters">
          <select class="select filter-select" data-f-sub aria-label="Lọc theo môn học">
            <option value="">Tất cả môn học</option>
            ${subjects.map((s) => `<option value="${s.id}" ${store.filters.subjectId === String(s.id) ? "selected" : ""}>${escapeHtml(s.code)} — ${escapeHtml(s.name)}</option>`).join("")}
          </select>
        </div>
      </div>

      ${
        list.length === 0
          ? renderEmptyState({ title: "Chưa có thống kê chuyên đề", description: "Thống kê tỷ lệ đúng theo chuyên đề được tổng hợp tự động từ các lượt thi." })
          : `<div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Sinh viên</th>
                    <th>Môn</th>
                    <th>Chuyên đề (sectionTag)</th>
                    <th class="col-num">Đã làm</th>
                    <th class="col-num">Trả lời đúng</th>
                    <th>Tỷ lệ chính xác</th>
                  </tr>
                </thead>
                <tbody>
                  ${list
                    .map(
                      (st) => `
                    <tr>
                      <td class="cell-primary">${escapeHtml(lookupUserShort(st.studentId))}</td>
                      <td><span class="code-pill">${escapeHtml(lookupSubjectCode(st.subjectId))}</span></td>
                      <td>${escapeHtml(st.sectionTag)}</td>
                      <td class="col-num">${st.totalAttempted}</td>
                      <td class="col-num">${st.totalCorrect}</td>
                      <td>${progressBar(st.accuracyRate, true)}</td>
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

  panel.querySelector("[data-f-sub]")?.addEventListener("change", (e) => {
    store.filters.subjectId = e.target.value;
    renderTopicStatsTab(panel);
  });
}

function renderNotificationsTab(panel, ctx) {
  const { notifications } = store.data;
  const list = notifications.filter((n) => {
    if (store.filters.notifRead === "false") return !n.isRead;
    if (store.filters.notifRead === "true") return Boolean(n.isRead);
    return true;
  });

  panel.innerHTML = `
    <section class="panel">
      <div class="table-toolbar">
        <div class="toolbar-filters">
          <select class="select filter-select" data-f-nread aria-label="Lọc trạng thái đã đọc">
            <option value="">Tất cả thông báo</option>
            <option value="false" ${store.filters.notifRead === "false" ? "selected" : ""}>Chưa đọc</option>
            <option value="true" ${store.filters.notifRead === "true" ? "selected" : ""}>Đã đọc</option>
          </select>
        </div>
      </div>

      ${
        list.length === 0
          ? renderEmptyState({ title: "Không có thông báo nào", description: "Gửi thông báo lịch thi hoặc nhắc nộp bài cho sinh viên." })
          : `<div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Người nhận</th>
                    <th>Nội dung thông báo</th>
                    <th>Loại</th>
                    <th>Trạng thái</th>
                    <th>Thời gian</th>
                    <th class="col-actions">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  ${list
                    .map(
                      (n) => `
                    <tr>
                      <td class="cell-primary">${escapeHtml(lookupUserShort(n.userId))}</td>
                      <td>
                        <div class="cell-primary">${escapeHtml(n.title)}</div>
                        <div class="cell-secondary cell-clamp">${escapeHtml(n.message)}</div>
                      </td>
                      <td>${statusBadge(n.type)}</td>
                      <td>${n.isRead ? statusBadge("CLOSED", "Đã đọc") : statusBadge("PENDING", "Chưa đọc")}</td>
                      <td class="tabular">${formatDateTime(n.createdAt)}</td>
                      <td class="col-actions">
                        <div class="row-actions">
                          ${
                            !n.isRead
                              ? `<button type="button" class="btn btn-ghost btn-sm" data-read-nt="${n.id}">Đã đọc</button>`
                              : ""
                          }
                          <button type="button" class="btn btn-ghost btn-icon btn-sm" data-del-nt="${n.id}" aria-label="Xóa thông báo">
                            ${icon("trash", "icon-sm")}
                          </button>
                        </div>
                      </td>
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

  panel.querySelector("[data-f-nread]")?.addEventListener("change", (e) => {
    store.filters.notifRead = e.target.value;
    renderNotificationsTab(panel, ctx);
  });
  panel.querySelectorAll("[data-read-nt]").forEach((b) =>
    b.addEventListener("click", async () => {
      try {
        await apiCall("exam", `/api/notifications/${b.dataset.readNt}/read`, { method: "PATCH" });
        showToast("Đã đánh dấu thông báo là đã đọc.", "success");
        await ctx.refresh();
      } catch (err) {
        showToast(err.message, "error");
      }
    })
  );
  panel.querySelectorAll("[data-del-nt]").forEach((b) =>
    b.addEventListener("click", () => {
      confirmAction({
        title: "Xóa thông báo này?",
        message: "Thông báo sẽ bị gỡ khỏi hộp thư của người nhận.",
        confirmLabel: "Xóa thông báo",
        onConfirm: async () => {
          await apiCall("exam", `/api/notifications/${b.dataset.delNt}`, { method: "DELETE" });
          showToast("Đã xóa thông báo.", "success");
          await ctx.refresh();
        },
      });
    })
  );
}

function openNotificationDrawer(ctx) {
  const { users } = store.data;
  openDrawer({
    title: "Gửi thông báo mới",
    subtitle: "Gửi thông báo nhắc lịch thi, bài tập hoặc tin hệ thống tới người dùng",
    bodyHtml: `
      <form id="notif-form" class="form-stack">
        <div class="form-grid-2">
          <div class="field">
            <label class="field-label">Người nhận <span class="req">*</span></label>
            <select name="userId" class="select" required>
              ${users.map((u) => `<option value="${u.id}">${escapeHtml(u.fullName)} (${escapeHtml(u.roleName)})</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label class="field-label">Phân loại</label>
            <select name="type" class="select">
              <option value="SYSTEM">Hệ thống (SYSTEM)</option>
              <option value="SCHEDULE">Lịch thi (SCHEDULE)</option>
              <option value="ASSIGNMENT">Bài tập (ASSIGNMENT)</option>
              <option value="EXAM_RESULT">Kết quả thi (EXAM_RESULT)</option>
            </select>
          </div>
        </div>
        <div class="field">
          <label class="field-label">Tiêu đề thông báo <span class="req">*</span></label>
          <input name="title" class="input" required placeholder="Nhắc lịch thi giữa kỳ LTW3" />
        </div>
        <div class="field">
          <label class="field-label">Nội dung chi tiết <span class="req">*</span></label>
          <textarea name="message" class="textarea" required placeholder="Nhập nội dung cần thông báo..."></textarea>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-cancel-drawer>Hủy</button>
      <button type="submit" form="notif-form" class="btn btn-primary">Gửi thông báo</button>
    `,
    onMount: (root) => {
      root.querySelector("[data-cancel-drawer]")?.addEventListener("click", closeDrawer);
      root.querySelector("#notif-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        try {
          await apiCall("exam", "/api/notifications", {
            method: "POST",
            body: {
              userId: Number(fd.get("userId")),
              type: String(fd.get("type")),
              title: String(fd.get("title") || "").trim(),
              message: String(fd.get("message") || "").trim(),
            },
          });
          showToast("Đã gửi thông báo thành công.", "success");
          closeDrawer();
          await ctx.refresh();
        } catch (err) {
          showToast(err.message, "error");
        }
      });
    },
  });
}
