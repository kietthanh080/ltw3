// Phân hệ 6: Lịch thi & Giám sát lượt thi (exam-service:8083)

import { apiCall } from "../api.js";
import {
  store,
  lookupClassroomName,
  lookupMockExamTitle,
  lookupSubjectCode,
  lookupUserShort,
} from "../store.js";
import {
  closeDrawer,
  confirmAction,
  escapeHtml,
  formatDateTime,
  formatDuration,
  icon,
  openDrawer,
  renderEmptyState,
  showToast,
  statusBadge,
  stripHtml,
  toInputDateTime,
} from "../ui.js";

export function renderSchedulesView(container, ctx) {
  const activeTab = store.tabs.schedules || "exam-schedules";
  const { examSchedules, examAttempts } = store.data;

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Lịch thi &amp; Giám sát lượt thi</h1>
        <p class="page-desc">Lên lịch ca thi theo lớp hoặc công khai toàn trường và kiểm tra chi tiết từng bài làm đã chấm điểm.</p>
      </div>
      <div class="page-actions">
        ${
          activeTab === "exam-schedules"
            ? `<button type="button" class="btn btn-primary" data-create-es>${icon("plus", "icon-sm")} Tạo lịch thi</button>`
            : ""
        }
      </div>
    </div>

    <div class="tab-bar" role="tablist">
      <button type="button" class="tab-btn" role="tab" aria-selected="${activeTab === "exam-schedules"}" data-tab="exam-schedules">
        Lịch thi <span class="tab-count">${examSchedules.length}</span>
      </button>
      <button type="button" class="tab-btn" role="tab" aria-selected="${activeTab === "attempts"}" data-tab="attempts">
        Lượt thi &amp; Kết quả <span class="tab-count">${examAttempts.length}</span>
      </button>
    </div>

    <div id="schedules-tab-panel"></div>
  `;

  container.querySelectorAll("[data-tab]").forEach((btn) =>
    btn.addEventListener("click", () => {
      store.tabs.schedules = btn.dataset.tab;
      ctx.render();
    })
  );

  container.querySelector("[data-create-es]")?.addEventListener("click", () => openExamScheduleDrawer(null, ctx));

  const panel = document.getElementById("schedules-tab-panel");
  if (activeTab === "exam-schedules") renderExamSchedulesTab(panel, ctx);
  else renderAttemptsTab(panel, ctx);
}

function renderExamSchedulesTab(panel, ctx) {
  const { examSchedules } = store.data;
  panel.innerHTML = `
    <section class="panel">
      ${
        examSchedules.length === 0
          ? renderEmptyState({ title: "Chưa có lịch thi nào", description: "Tạo lịch thi mới để gán khung giờ mở đề cho lớp học." })
          : `<div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Tên kỳ thi</th>
                    <th>Đề thi mẫu</th>
                    <th>Phạm vi</th>
                    <th>Khung giờ mở – đóng</th>
                    <th class="col-num">Vào trễ / Lượt</th>
                    <th>Trạng thái</th>
                    <th class="col-actions">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  ${examSchedules
                    .map(
                      (s) => `
                    <tr>
                      <td>
                        <div class="cell-primary">${escapeHtml(s.title)}</div>
                        <div class="cell-secondary">${escapeHtml(lookupSubjectCode(s.subjectId))}</div>
                      </td>
                      <td>${escapeHtml(lookupMockExamTitle(s.mockExamId))}</td>
                      <td>${escapeHtml(lookupClassroomName(s.classroomId))}</td>
                      <td class="tabular">
                        ${formatDateTime(s.startAt)}<br/>
                        <span class="cell-secondary">→ ${formatDateTime(s.endAt)}</span>
                      </td>
                      <td class="col-num">${s.lateEntryMinutes ?? 15}p · ${s.maxAttempts ?? 1} lượt</td>
                      <td>${statusBadge(s.status)}</td>
                      <td class="col-actions">
                        <div class="row-actions">
                          <button type="button" class="btn btn-ghost btn-sm" data-edit-es="${s.id}">Sửa</button>
                          <button type="button" class="btn btn-ghost btn-icon btn-sm" data-del-es="${s.id}" aria-label="Xóa lịch thi">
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

  panel.querySelectorAll("[data-edit-es]").forEach((b) =>
    b.addEventListener("click", () => {
      const item = examSchedules.find((s) => String(s.id) === b.dataset.editEs);
      if (item) openExamScheduleDrawer(item, ctx);
    })
  );
  panel.querySelectorAll("[data-del-es]").forEach((b) =>
    b.addEventListener("click", () => {
      confirmAction({
        title: "Xóa lịch thi này?",
        message: "Lịch thi sẽ bị gỡ bỏ. Các lượt thi đã nộp vẫn được giữ lại (scheduleId = null).",
        confirmLabel: "Xóa lịch thi",
        onConfirm: async () => {
          await apiCall("exam", `/api/exam-schedules/${b.dataset.delEs}`, { method: "DELETE" });
          showToast("Đã xóa lịch thi.", "success");
          await ctx.refresh();
        },
      });
    })
  );
}

function openExamScheduleDrawer(existing, ctx) {
  const { mockExams, classrooms, subjects } = store.data;
  const isEdit = Boolean(existing);
  openDrawer({
    title: isEdit ? "Cập nhật lịch thi" : "Tạo lịch thi mới",
    subtitle: "Thời gian mở thi (startAt) phải sớm hơn thời gian đóng (endAt)",
    bodyHtml: `
      <form id="es-form" class="form-stack">
        <div class="field">
          <label class="field-label">Tên kỳ thi <span class="req">*</span></label>
          <input name="title" class="input" required value="${escapeHtml(existing?.title || "")}" placeholder="Thi cuối kỳ LTW3 - Nhóm 01" />
        </div>
        <div class="field">
          <label class="field-label">Đề thi mẫu <span class="req">*</span></label>
          <select name="mockExamId" class="select" required>
            ${mockExams.map((m) => `<option value="${escapeHtml(m.id)}" ${existing?.mockExamId === m.id ? "selected" : ""}>${escapeHtml(m.title)}</option>`).join("")}
          </select>
        </div>
        <div class="form-grid-2">
          <div class="field">
            <label class="field-label">Môn học <span class="req">*</span></label>
            <select name="subjectId" class="select" required>
              ${subjects.map((s) => `<option value="${s.id}" ${Number(existing?.subjectId) === s.id ? "selected" : ""}>${escapeHtml(s.code)}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label class="field-label">Phạm vi lớp học</label>
            <select name="classroomId" class="select">
              <option value="">Công khai toàn trường</option>
              ${classrooms.map((c) => `<option value="${c.id}" ${Number(existing?.classroomId) === c.id ? "selected" : ""}>${escapeHtml(c.name)}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="form-grid-2">
          <div class="field">
            <label class="field-label">Mở thi lúc <span class="req">*</span></label>
            <input name="startAt" class="input" type="datetime-local" required value="${toInputDateTime(existing?.startAt || "2026-12-27T08:00")}" />
          </div>
          <div class="field">
            <label class="field-label">Đóng thi lúc <span class="req">*</span></label>
            <input name="endAt" class="input" type="datetime-local" required value="${toInputDateTime(existing?.endAt || "2026-12-27T10:00")}" />
          </div>
        </div>
        <div class="form-grid-2">
          <div class="field">
            <label class="field-label">Cho phép vào trễ (phút)</label>
            <input name="lateEntryMinutes" class="input tabular" type="number" min="0" value="${existing?.lateEntryMinutes ?? 15}" />
          </div>
          <div class="field">
            <label class="field-label">Số lượt thi tối đa</label>
            <input name="maxAttempts" class="input tabular" type="number" min="1" value="${existing?.maxAttempts ?? 1}" />
          </div>
        </div>
        <div class="field">
          <label class="field-label">Trạng thái</label>
          <select name="status" class="select">
            ${["SCHEDULED", "ONGOING", "CLOSED"].map((st) => `<option value="${st}" ${(existing?.status || "SCHEDULED") === st ? "selected" : ""}>${st}</option>`).join("")}
          </select>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-cancel-drawer>Hủy</button>
      <button type="submit" form="es-form" class="btn btn-primary">${isEdit ? "Lưu lịch thi" : "Tạo lịch thi"}</button>
    `,
    onMount: (root) => {
      root.querySelector("[data-cancel-drawer]")?.addEventListener("click", closeDrawer);
      root.querySelector("#es-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const clsVal = String(fd.get("classroomId") || "");
        const payload = {
          title: String(fd.get("title") || "").trim(),
          mockExamId: String(fd.get("mockExamId")),
          subjectId: Number(fd.get("subjectId")),
          classroomId: clsVal ? Number(clsVal) : null,
          startAt: `${fd.get("startAt")}:00`,
          endAt: `${fd.get("endAt")}:00`,
          lateEntryMinutes: Number(fd.get("lateEntryMinutes") || 0),
          maxAttempts: Number(fd.get("maxAttempts") || 1),
          status: String(fd.get("status")),
        };
        try {
          if (isEdit) await apiCall("exam", `/api/exam-schedules/${existing.id}`, { method: "PUT", body: payload });
          else await apiCall("exam", "/api/exam-schedules", { method: "POST", body: payload });
          showToast("Đã lưu lịch thi.", "success");
          closeDrawer();
          await ctx.refresh();
        } catch (err) {
          showToast(err.message, "error");
        }
      });
    },
  });
}

function renderAttemptsTab(panel, ctx) {
  const { examAttempts } = store.data;
  const filtered = examAttempts.filter(
    (a) => !store.filters.attemptStatus || a.status === store.filters.attemptStatus
  );

  panel.innerHTML = `
    <section class="panel">
      <div class="table-toolbar">
        <div class="toolbar-filters">
          <select class="select filter-select" data-f-attstatus aria-label="Lọc trạng thái lượt thi">
            <option value="">Mọi trạng thái</option>
            <option value="IN_PROGRESS" ${store.filters.attemptStatus === "IN_PROGRESS" ? "selected" : ""}>Đang làm bài</option>
            <option value="SUBMITTED" ${store.filters.attemptStatus === "SUBMITTED" ? "selected" : ""}>Đã nộp</option>
            <option value="EXPIRED" ${store.filters.attemptStatus === "EXPIRED" ? "selected" : ""}>Hết giờ</option>
          </select>
        </div>
      </div>

      ${
        filtered.length === 0
          ? renderEmptyState({ title: "Không có lượt thi nào", description: "Chưa có thí sinh nào ở trạng thái đã chọn." })
          : `<div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th class="col-num" style="width:52px">ID</th>
                    <th style="min-width:135px">Sinh viên</th>
                    <th style="min-width:190px">Đề thi</th>
                    <th>Chế độ</th>
                    <th>Trạng thái</th>
                    <th class="col-num">Điểm (Đúng)</th>
                    <th class="col-num">Thời lượng</th>
                    <th class="col-actions">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  ${filtered
                    .map(
                      (a) => `
                    <tr>
                      <td class="col-num mono">${a.id}</td>
                      <td class="cell-primary">${escapeHtml(lookupUserShort(a.studentId))}</td>
                      <td>${escapeHtml(lookupMockExamTitle(a.mockExamId))}</td>
                      <td>${statusBadge(a.mode)}</td>
                      <td>${statusBadge(a.status)}</td>
                      <td class="col-num mono"><strong>${Number(a.score ?? 0).toFixed(2)}</strong> <span class="cell-secondary">(${a.totalCorrect ?? 0}/${a.totalQuestions ?? 0})</span></td>
                      <td class="col-num">${formatDuration(a.durationSeconds)}</td>
                      <td class="col-actions">
                        <div class="row-actions">
                          <button type="button" class="btn btn-secondary btn-sm" data-view-result="${a.id}" ${a.status === "IN_PROGRESS" ? "disabled" : ""}>
                            Chi tiết
                          </button>
                          <button type="button" class="btn btn-ghost btn-icon btn-sm" data-del-att="${a.id}" aria-label="Xóa lượt thi">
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

  panel.querySelector("[data-f-attstatus]")?.addEventListener("change", (e) => {
    store.filters.attemptStatus = e.target.value;
    renderAttemptsTab(panel, ctx);
  });
  panel.querySelectorAll("[data-view-result]").forEach((b) =>
    b.addEventListener("click", () => openAttemptResultDrawer(Number(b.dataset.viewResult)))
  );
  panel.querySelectorAll("[data-del-att]").forEach((b) =>
    b.addEventListener("click", () => {
      confirmAction({
        title: `Xóa lượt thi #${b.dataset.delAtt}?`,
        message: "Thao tác này sẽ xóa lượt thi cùng các câu trả lời đã lưu của thí sinh.",
        confirmLabel: "Xóa lượt thi",
        onConfirm: async () => {
          await apiCall("exam", `/api/exam-attempts/${b.dataset.delAtt}`, { method: "DELETE" });
          showToast("Đã xóa lượt thi.", "success");
          await ctx.refresh();
        },
      });
    })
  );
}

async function openAttemptResultDrawer(attemptId) {
  openDrawer({
    title: `Chi tiết bài làm #${attemptId}`,
    bodyHtml: `<div class="form-stack"><div class="skeleton-line" style="width:70%"></div><div class="skeleton-line" style="width:90%"></div></div>`,
  });
  try {
    const res = await apiCall("exam", `/api/exam-attempts/${attemptId}/result`);
    const att = res.attempt || {};
    const answers = res.answers || [];
    openDrawer({
      title: `Bài làm #${attemptId} — ${lookupUserShort(att.studentId)}`,
      subtitle: res.mockExamTitle || lookupMockExamTitle(att.mockExamId),
      bodyHtml: `
        <div class="kv-list">
          <div>
            <div class="kv-item-label">Điểm số</div>
            <div class="kv-item-value mono">${Number(att.score ?? 0).toFixed(2)} / 10.00</div>
          </div>
          <div>
            <div class="kv-item-label">Kết quả đánh giá</div>
            <div class="kv-item-value">${res.passed ? statusBadge("APPROVED", "Đạt yêu cầu") : statusBadge("EXPIRED", "Chưa đạt")}</div>
          </div>
          <div>
            <div class="kv-item-label">Số câu đúng</div>
            <div class="kv-item-value tabular">${att.totalCorrect ?? 0} / ${att.totalQuestions ?? 0}</div>
          </div>
          <div>
            <div class="kv-item-label">Thời gian làm bài</div>
            <div class="kv-item-value tabular">${formatDuration(att.durationSeconds)}</div>
          </div>
        </div>

        <div class="drawer-section-title">Chi tiết từng câu trả lời (${answers.length})</div>
        ${
          answers.length === 0
            ? `<p class="cell-secondary">Chưa có bản ghi câu trả lời chi tiết.</p>`
            : answers
                .map(
                  (ans, i) => `
              <div class="answer-item">
                <div style="display:flex;justify-content:space-between;gap:8px;align-items:center">
                  <strong class="tabular">Câu ${i + 1} · ${escapeHtml(ans.sectionTag || "Chung")}</strong>
                  ${ans.isCorrect ? statusBadge("APPROVED", "Đúng") : statusBadge("EXPIRED", "Sai")}
                </div>
                <div>${escapeHtml(stripHtml(ans.contentHtml))}</div>
                <div class="cell-secondary mono">Đáp án đã chọn: ${escapeHtml(ans.selectedOption || "(Bỏ trống)")}</div>
                ${ans.explanationHtml ? `<div class="cell-secondary">Giải thích: ${escapeHtml(stripHtml(ans.explanationHtml))}</div>` : ""}
              </div>
            `
                )
                .join("")
        }
      `,
      footerHtml: `<button type="button" class="btn btn-secondary" data-close-res>Đóng</button>`,
      onMount: (root) => root.querySelector("[data-close-res]")?.addEventListener("click", closeDrawer),
    });
  } catch (err) {
    closeDrawer();
    showToast(err.message, "error");
  }
}
