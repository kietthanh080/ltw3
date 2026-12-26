// Phân hệ 4: Chương trình học (Chương & Bài học), Lịch học và Bài tập lớp (classroom-learning-service:8082)

import { apiCall } from "../api.js";
import { store, lookupClassroomName, lookupMockExamTitle } from "../store.js";
import {
  closeDrawer,
  confirmAction,
  escapeHtml,
  formatDateOnly,
  formatDateTime,
  icon,
  openDrawer,
  renderEmptyState,
  showToast,
  statusBadge,
  toInputDateTime,
} from "../ui.js";

export function renderCurriculumView(container, ctx) {
  const activeTab = store.tabs.curriculum || "tree";
  const { sections, lessons, classSchedules, classroomAssignments } = store.data;

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Chương trình &amp; Lịch học</h1>
        <p class="page-desc">Biên soạn cây Chương → Bài học, xếp lịch giảng dạy trực tuyến và giao bài tập cho từng lớp.</p>
      </div>
      <div class="page-actions">
        ${
          activeTab === "tree"
            ? `<button type="button" class="btn btn-primary" data-create-section>${icon("plus", "icon-sm")} Thêm chương học</button>`
            : activeTab === "schedules"
            ? `<button type="button" class="btn btn-primary" data-create-schedule>${icon("plus", "icon-sm")} Tạo buổi học</button>`
            : `<button type="button" class="btn btn-primary" data-create-assignment>${icon("plus", "icon-sm")} Giao bài tập mới</button>`
        }
      </div>
    </div>

    <div class="tab-bar" role="tablist">
      <button type="button" class="tab-btn" role="tab" aria-selected="${activeTab === "tree"}" data-tab="tree">
        Chương &amp; Bài học <span class="tab-count">${sections.length} · ${lessons.length}</span>
      </button>
      <button type="button" class="tab-btn" role="tab" aria-selected="${activeTab === "schedules"}" data-tab="schedules">
        Lịch học <span class="tab-count">${classSchedules.length}</span>
      </button>
      <button type="button" class="tab-btn" role="tab" aria-selected="${activeTab === "assignments"}" data-tab="assignments">
        Bài tập lớp <span class="tab-count">${classroomAssignments.length}</span>
      </button>
    </div>

    <div id="curriculum-tab-panel"></div>
  `;

  container.querySelectorAll("[data-tab]").forEach((btn) =>
    btn.addEventListener("click", () => {
      store.tabs.curriculum = btn.dataset.tab;
      ctx.render();
    })
  );

  container.querySelector("[data-create-section]")?.addEventListener("click", () => openSectionDrawer(null, ctx));
  container.querySelector("[data-create-schedule]")?.addEventListener("click", () => openScheduleDrawer(null, ctx));
  container.querySelector("[data-create-assignment]")?.addEventListener("click", () => openAssignmentDrawer(null, ctx));

  const panel = document.getElementById("curriculum-tab-panel");
  if (activeTab === "tree") renderCurriculumTree(panel, ctx);
  else if (activeTab === "schedules") renderClassSchedulesTab(panel, ctx);
  else renderAssignmentsTab(panel, ctx);
}

function renderCurriculumTree(panel, ctx) {
  const { classrooms, sections, lessons } = store.data;
  const selectedClass = store.filters.classroomId || (classrooms[0] ? String(classrooms[0].id) : "");
  const classSections = sections
    .filter((s) => !selectedClass || String(s.classroomId) === selectedClass)
    .sort((a, b) => (a.orderIndex || 0) - (b.orderIndex || 0));

  panel.innerHTML = `
    <section class="panel">
      <div class="table-toolbar">
        <div class="toolbar-filters">
          <select class="select filter-select" data-filter-class aria-label="Chọn lớp học">
            <option value="">Tất cả lớp học</option>
            ${classrooms.map((c) => `<option value="${c.id}" ${selectedClass === String(c.id) ? "selected" : ""}>${escapeHtml(c.name)}</option>`).join("")}
          </select>
        </div>
      </div>

      ${
        classSections.length === 0
          ? renderEmptyState({
              title: "Lớp học chưa có chương nào",
              description: "Tạo chương học đầu tiên rồi thêm các bài giảng video hoặc tài liệu PDF vào bên trong.",
            })
          : `<div class="tree-list">
              ${classSections
                .map((sec) => {
                  const secLessons = lessons
                    .filter((l) => l.sectionId === sec.id)
                    .sort((a, b) => (a.orderIndex || 0) - (b.orderIndex || 0));
                  return `
                    <div class="tree-section">
                      <div class="tree-section-head">
                        <div>
                          <div class="cell-primary">${escapeHtml(sec.title)}</div>
                          <div class="cell-secondary tabular">
                            ${escapeHtml(lookupClassroomName(sec.classroomId))} · Thứ tự #${sec.orderIndex ?? 0} · ${secLessons.length} bài học
                          </div>
                        </div>
                        <div class="row-actions">
                          <button type="button" class="btn btn-secondary btn-sm" data-add-lesson="${sec.id}">
                            ${icon("plus", "icon-sm")} Thêm bài học
                          </button>
                          <button type="button" class="btn btn-ghost btn-sm" data-edit-sec="${sec.id}">Sửa</button>
                          <button type="button" class="btn btn-ghost btn-icon btn-sm" data-del-sec="${sec.id}" aria-label="Xóa chương học">
                            ${icon("trash", "icon-sm")}
                          </button>
                        </div>
                      </div>
                      <ul class="tree-lessons">
                        ${
                          secLessons.length === 0
                            ? `<li class="tree-lesson-row"><span class="cell-secondary">Chưa có bài học trong chương này.</span></li>`
                            : secLessons
                                .map(
                                  (l) => `
                              <li class="tree-lesson-row">
                                <div>
                                  <div class="cell-primary">${escapeHtml(l.title)}</div>
                                  <div class="cell-secondary">
                                    ${l.videoUrl ? "Có video bài giảng" : "Không video"} · ${l.attachmentPdfUrl ? "Có tài liệu PDF" : "Không PDF"}
                                  </div>
                                </div>
                                <div class="row-actions">
                                  <button type="button" class="btn btn-ghost btn-sm" data-edit-lesson="${l.id}">Sửa</button>
                                  <button type="button" class="btn btn-ghost btn-icon btn-sm" data-del-lesson="${l.id}" aria-label="Xóa bài học">
                                    ${icon("trash", "icon-sm")}
                                  </button>
                                </div>
                              </li>
                            `
                                )
                                .join("")
                        }
                      </ul>
                    </div>
                  `;
                })
                .join("")}
            </div>`
      }
    </section>
  `;

  panel.querySelector("[data-filter-class]")?.addEventListener("change", (e) => {
    store.filters.classroomId = e.target.value;
    renderCurriculumTree(panel, ctx);
  });
  panel.querySelectorAll("[data-add-lesson]").forEach((b) =>
    b.addEventListener("click", () => openLessonDrawer(null, Number(b.dataset.addLesson), ctx))
  );
  panel.querySelectorAll("[data-edit-sec]").forEach((b) =>
    b.addEventListener("click", () => {
      const sec = sections.find((s) => String(s.id) === b.dataset.editSec);
      if (sec) openSectionDrawer(sec, ctx);
    })
  );
  panel.querySelectorAll("[data-del-sec]").forEach((b) =>
    b.addEventListener("click", () => {
      confirmAction({
        title: "Xóa chương học này?",
        message: "Toàn bộ bài học nằm trong chương này cũng sẽ bị xóa theo khóa ngoại.",
        confirmLabel: "Xóa chương học",
        onConfirm: async () => {
          await apiCall("learning", `/api/sections/${b.dataset.delSec}`, { method: "DELETE" });
          showToast("Đã xóa chương học.", "success");
          await ctx.refresh();
        },
      });
    })
  );
  panel.querySelectorAll("[data-edit-lesson]").forEach((b) =>
    b.addEventListener("click", () => {
      const lesson = lessons.find((l) => String(l.id) === b.dataset.editLesson);
      if (lesson) openLessonDrawer(lesson, lesson.sectionId, ctx);
    })
  );
  panel.querySelectorAll("[data-del-lesson]").forEach((b) =>
    b.addEventListener("click", () => {
      confirmAction({
        title: "Xóa bài học này?",
        message: "Thao tác xóa bài học sẽ xóa tiến độ học liên quan của sinh viên.",
        confirmLabel: "Xóa bài học",
        onConfirm: async () => {
          await apiCall("learning", `/api/lessons/${b.dataset.delLesson}`, { method: "DELETE" });
          showToast("Đã xóa bài học.", "success");
          await ctx.refresh();
        },
      });
    })
  );
}

function openSectionDrawer(existing, ctx) {
  const { classrooms } = store.data;
  const isEdit = Boolean(existing);
  openDrawer({
    title: isEdit ? "Chỉnh sửa chương học" : "Thêm chương học mới",
    bodyHtml: `
      <form id="sec-form" class="form-stack">
        <div class="field">
          <label class="field-label">Lớp học <span class="req">*</span></label>
          <select name="classroomId" class="select" required>
            ${classrooms.map((c) => `<option value="${c.id}" ${Number(existing?.classroomId || store.filters.classroomId) === c.id ? "selected" : ""}>${escapeHtml(c.name)}</option>`).join("")}
          </select>
        </div>
        <div class="field">
          <label class="field-label">Tiêu đề chương <span class="req">*</span></label>
          <input name="title" class="input" required value="${escapeHtml(existing?.title || "")}" placeholder="Chương 3: Kiểm thử & Triển khai" />
        </div>
        <div class="field">
          <label class="field-label">Thứ tự hiển thị</label>
          <input name="orderIndex" class="input tabular" type="number" min="0" value="${existing?.orderIndex ?? 1}" />
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-cancel-drawer>Hủy</button>
      <button type="submit" form="sec-form" class="btn btn-primary">${isEdit ? "Lưu chương" : "Tạo chương"}</button>
    `,
    onMount: (root) => {
      root.querySelector("[data-cancel-drawer]")?.addEventListener("click", closeDrawer);
      root.querySelector("#sec-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const payload = {
          classroomId: Number(fd.get("classroomId")),
          title: String(fd.get("title") || "").trim(),
          orderIndex: Number(fd.get("orderIndex") || 0),
        };
        try {
          if (isEdit) await apiCall("learning", `/api/sections/${existing.id}`, { method: "PUT", body: payload });
          else await apiCall("learning", "/api/sections", { method: "POST", body: payload });
          showToast("Đã lưu chương học.", "success");
          closeDrawer();
          await ctx.refresh();
        } catch (err) {
          showToast(err.message, "error");
        }
      });
    },
  });
}

function openLessonDrawer(existing, sectionId, ctx) {
  const isEdit = Boolean(existing);
  openDrawer({
    title: isEdit ? "Chỉnh sửa bài học" : "Thêm bài học mới",
    bodyHtml: `
      <form id="lesson-form" class="form-stack">
        <div class="field">
          <label class="field-label">Tiêu đề bài học <span class="req">*</span></label>
          <input name="title" class="input" required value="${escapeHtml(existing?.title || "")}" placeholder="Bài 4: Tối ưu hóa truy vấn JPA" />
        </div>
        <div class="form-grid-2">
          <div class="field">
            <label class="field-label">Thứ tự bài</label>
            <input name="orderIndex" class="input tabular" type="number" min="0" value="${existing?.orderIndex ?? 1}" />
          </div>
          <div class="field">
            <label class="field-label">Link Video bài giảng</label>
            <input name="videoUrl" class="input" type="url" value="${escapeHtml(existing?.videoUrl || "")}" placeholder="https://..." />
          </div>
        </div>
        <div class="field">
          <label class="field-label">Link tài liệu PDF</label>
          <input name="attachmentPdfUrl" class="input" type="url" value="${escapeHtml(existing?.attachmentPdfUrl || "")}" placeholder="https://..." />
        </div>
        <div class="field">
          <label class="field-label">Nội dung bài học (HTML / văn bản)</label>
          <textarea name="contentHtml" class="textarea">${escapeHtml(existing?.contentHtml || "")}</textarea>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-cancel-drawer>Hủy</button>
      <button type="submit" form="lesson-form" class="btn btn-primary">${isEdit ? "Lưu bài học" : "Thêm bài học"}</button>
    `,
    onMount: (root) => {
      root.querySelector("[data-cancel-drawer]")?.addEventListener("click", closeDrawer);
      root.querySelector("#lesson-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const payload = {
          sectionId,
          title: String(fd.get("title") || "").trim(),
          orderIndex: Number(fd.get("orderIndex") || 0),
          videoUrl: String(fd.get("videoUrl") || "").trim() || null,
          attachmentPdfUrl: String(fd.get("attachmentPdfUrl") || "").trim() || null,
          contentHtml: String(fd.get("contentHtml") || "").trim(),
        };
        try {
          if (isEdit) await apiCall("learning", `/api/lessons/${existing.id}`, { method: "PUT", body: payload });
          else await apiCall("learning", "/api/lessons", { method: "POST", body: payload });
          showToast("Đã lưu bài học.", "success");
          closeDrawer();
          await ctx.refresh();
        } catch (err) {
          showToast(err.message, "error");
        }
      });
    },
  });
}

function renderClassSchedulesTab(panel, ctx) {
  const { classSchedules } = store.data;
  const filtered = classSchedules.filter(
    (s) => !store.filters.scheduleStatus || s.status === store.filters.scheduleStatus
  );

  panel.innerHTML = `
    <section class="panel">
      <div class="table-toolbar">
        <div class="toolbar-filters">
          <select class="select filter-select" data-filter-sstatus aria-label="Lọc trạng thái buổi học">
            <option value="">Mọi trạng thái</option>
            <option value="LIVE" ${store.filters.scheduleStatus === "LIVE" ? "selected" : ""}>Đang học (LIVE)</option>
            <option value="UPCOMING" ${store.filters.scheduleStatus === "UPCOMING" ? "selected" : ""}>Sắp diễn ra (UPCOMING)</option>
            <option value="COMPLETED" ${store.filters.scheduleStatus === "COMPLETED" ? "selected" : ""}>Hoàn thành (COMPLETED)</option>
            <option value="CANCELLED" ${store.filters.scheduleStatus === "CANCELLED" ? "selected" : ""}>Đã hủy (CANCELLED)</option>
          </select>
        </div>
      </div>

      ${
        filtered.length === 0
          ? renderEmptyState({ title: "Không có buổi học nào", description: "Tạo lịch học mới để thông báo thời khóa biểu tới sinh viên." })
          : `<div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Buổi học</th>
                    <th>Lớp học</th>
                    <th>Ngày &amp; Khung giờ</th>
                    <th>Trạng thái</th>
                    <th class="col-actions">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  ${filtered
                    .map(
                      (s) => `
                    <tr>
                      <td>
                        <div class="cell-primary">${escapeHtml(s.title)}</div>
                        <div class="cell-secondary cell-clamp">${escapeHtml(s.note || s.meetingUrl || "—")}</div>
                      </td>
                      <td>${escapeHtml(lookupClassroomName(s.classroomId))}</td>
                      <td class="tabular">
                        ${formatDateOnly(s.scheduleDate)}<br/>
                        <span class="cell-secondary mono">${String(s.startTime || "").slice(0, 5)} – ${String(s.endTime || "").slice(0, 5)}</span>
                      </td>
                      <td>${statusBadge(s.status)}</td>
                      <td class="col-actions">
                        <div class="row-actions">
                          <button type="button" class="btn btn-ghost btn-sm" data-edit-cs="${s.id}">Sửa</button>
                          <button type="button" class="btn btn-ghost btn-icon btn-sm" data-del-cs="${s.id}" aria-label="Xóa lịch học">${icon("trash", "icon-sm")}</button>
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

  panel.querySelector("[data-filter-sstatus]")?.addEventListener("change", (e) => {
    store.filters.scheduleStatus = e.target.value;
    renderClassSchedulesTab(panel, ctx);
  });
  panel.querySelectorAll("[data-edit-cs]").forEach((b) =>
    b.addEventListener("click", () => {
      const item = classSchedules.find((s) => String(s.id) === b.dataset.editCs);
      if (item) openScheduleDrawer(item, ctx);
    })
  );
  panel.querySelectorAll("[data-del-cs]").forEach((b) =>
    b.addEventListener("click", () => {
      confirmAction({
        title: "Xóa lịch buổi học này?",
        message: "Buổi học sẽ bị xóa khỏi thời khóa biểu của lớp.",
        confirmLabel: "Xóa lịch học",
        onConfirm: async () => {
          await apiCall("learning", `/api/class-schedules/${b.dataset.delCs}`, { method: "DELETE" });
          showToast("Đã xóa lịch học.", "success");
          await ctx.refresh();
        },
      });
    })
  );
}

function openScheduleDrawer(existing, ctx) {
  const { classrooms } = store.data;
  const isEdit = Boolean(existing);
  openDrawer({
    title: isEdit ? "Cập nhật lịch học" : "Tạo lịch buổi học mới",
    subtitle: "Giờ bắt đầu phải đứng trước giờ kết thúc",
    bodyHtml: `
      <form id="cs-form" class="form-stack">
        <div class="field">
          <label class="field-label">Lớp học <span class="req">*</span></label>
          <select name="classroomId" class="select" required>
            ${classrooms.map((c) => `<option value="${c.id}" ${Number(existing?.classroomId) === c.id ? "selected" : ""}>${escapeHtml(c.name)}</option>`).join("")}
          </select>
        </div>
        <div class="field">
          <label class="field-label">Tiêu đề buổi học <span class="req">*</span></label>
          <input name="title" class="input" required value="${escapeHtml(existing?.title || "")}" />
        </div>
        <div class="form-grid-2">
          <div class="field">
            <label class="field-label">Ngày học <span class="req">*</span></label>
            <input name="scheduleDate" class="input" type="date" required value="${escapeHtml(existing?.scheduleDate || "2026-12-27")}" />
          </div>
          <div class="field">
            <label class="field-label">Trạng thái</label>
            <select name="status" class="select">
              ${["UPCOMING", "LIVE", "COMPLETED", "CANCELLED"].map((st) => `<option value="${st}" ${(existing?.status || "UPCOMING") === st ? "selected" : ""}>${st}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="form-grid-2">
          <div class="field">
            <label class="field-label">Giờ bắt đầu <span class="req">*</span></label>
            <input name="startTime" class="input" type="time" required value="${String(existing?.startTime || "08:00").slice(0, 5)}" />
          </div>
          <div class="field">
            <label class="field-label">Giờ kết thúc <span class="req">*</span></label>
            <input name="endTime" class="input" type="time" required value="${String(existing?.endTime || "10:00").slice(0, 5)}" />
          </div>
        </div>
        <div class="field">
          <label class="field-label">Link phòng học trực tuyến</label>
          <input name="meetingUrl" class="input" type="url" value="${escapeHtml(existing?.meetingUrl || "")}" placeholder="https://meet.example.com/..." />
        </div>
        <div class="field">
          <label class="field-label">Ghi chú</label>
          <textarea name="note" class="textarea">${escapeHtml(existing?.note || "")}</textarea>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-cancel-drawer>Hủy</button>
      <button type="submit" form="cs-form" class="btn btn-primary">${isEdit ? "Lưu thay đổi" : "Tạo lịch học"}</button>
    `,
    onMount: (root) => {
      root.querySelector("[data-cancel-drawer]")?.addEventListener("click", closeDrawer);
      root.querySelector("#cs-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const startTime = `${fd.get("startTime")}:00`;
        const endTime = `${fd.get("endTime")}:00`;
        const payload = {
          classroomId: Number(fd.get("classroomId")),
          title: String(fd.get("title") || "").trim(),
          scheduleDate: String(fd.get("scheduleDate")),
          startTime,
          endTime,
          status: String(fd.get("status")),
          meetingUrl: String(fd.get("meetingUrl") || "").trim() || null,
          note: String(fd.get("note") || "").trim() || null,
        };
        try {
          if (isEdit) await apiCall("learning", `/api/class-schedules/${existing.id}`, { method: "PUT", body: payload });
          else await apiCall("learning", "/api/class-schedules", { method: "POST", body: payload });
          showToast("Đã lưu lịch học.", "success");
          closeDrawer();
          await ctx.refresh();
        } catch (err) {
          showToast(err.message, "error");
        }
      });
    },
  });
}

function renderAssignmentsTab(panel, ctx) {
  const { classroomAssignments } = store.data;
  panel.innerHTML = `
    <section class="panel">
      ${
        classroomAssignments.length === 0
          ? renderEmptyState({ title: "Chưa có bài tập nào", description: "Giao bài tập gắn với đề thi mẫu cho lớp học." })
          : `<div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Tiêu đề bài tập</th>
                    <th>Lớp học</th>
                    <th>Đề thi mẫu</th>
                    <th>Hạn nộp</th>
                    <th class="col-num">Lượt tối đa</th>
                    <th class="col-actions">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  ${classroomAssignments
                    .map(
                      (a) => `
                    <tr>
                      <td class="cell-primary">${escapeHtml(a.title)}</td>
                      <td>${escapeHtml(lookupClassroomName(a.classroomId))}</td>
                      <td>${escapeHtml(lookupMockExamTitle(a.mockExamId))}</td>
                      <td class="tabular">${formatDateTime(a.deadline)}</td>
                      <td class="col-num">${a.maxAttempts}</td>
                      <td class="col-actions">
                        <div class="row-actions">
                          <button type="button" class="btn btn-ghost btn-sm" data-edit-asg="${a.id}">Sửa</button>
                          <button type="button" class="btn btn-ghost btn-icon btn-sm" data-del-asg="${a.id}" aria-label="Xóa bài tập">${icon("trash", "icon-sm")}</button>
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

  panel.querySelectorAll("[data-edit-asg]").forEach((b) =>
    b.addEventListener("click", () => {
      const item = classroomAssignments.find((a) => String(a.id) === b.dataset.editAsg);
      if (item) openAssignmentDrawer(item, ctx);
    })
  );
  panel.querySelectorAll("[data-del-asg]").forEach((b) =>
    b.addEventListener("click", () => {
      confirmAction({
        title: "Xóa bài tập lớp?",
        message: "Bài tập sẽ bị gỡ khỏi danh sách bài giao của lớp học.",
        confirmLabel: "Xóa bài tập",
        onConfirm: async () => {
          await apiCall("learning", `/api/classroom-assignments/${b.dataset.delAsg}`, { method: "DELETE" });
          showToast("Đã xóa bài tập.", "success");
          await ctx.refresh();
        },
      });
    })
  );
}

function openAssignmentDrawer(existing, ctx) {
  const { classrooms, mockExams } = store.data;
  const isEdit = Boolean(existing);
  openDrawer({
    title: isEdit ? "Cập nhật bài tập" : "Giao bài tập mới cho lớp",
    subtitle: "Gắn đề thi mẫu từ exam-service với hạn nộp và số lượt làm tối đa",
    bodyHtml: `
      <form id="asg-form" class="form-stack">
        <div class="field">
          <label class="field-label">Tiêu đề bài tập <span class="req">*</span></label>
          <input name="title" class="input" required value="${escapeHtml(existing?.title || "")}" placeholder="Bài tập ôn tập Chương 2" />
        </div>
        <div class="form-grid-2">
          <div class="field">
            <label class="field-label">Lớp học <span class="req">*</span></label>
            <select name="classroomId" class="select" required>
              ${classrooms.map((c) => `<option value="${c.id}" ${Number(existing?.classroomId) === c.id ? "selected" : ""}>${escapeHtml(c.name)}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label class="field-label">Số lượt làm tối đa <span class="req">*</span></label>
            <input name="maxAttempts" class="input tabular" type="number" min="1" required value="${existing?.maxAttempts ?? 3}" />
          </div>
        </div>
        <div class="field">
          <label class="field-label">Đề thi mẫu <span class="req">*</span></label>
          <select name="mockExamId" class="select" required>
            ${mockExams.map((m) => `<option value="${escapeHtml(m.id)}" ${existing?.mockExamId === m.id ? "selected" : ""}>${escapeHtml(m.title)}</option>`).join("")}
          </select>
        </div>
        <div class="form-grid-2">
          <div class="field">
            <label class="field-label">Thời gian mở</label>
            <input name="startTime" class="input" type="datetime-local" value="${toInputDateTime(existing?.startTime)}" />
          </div>
          <div class="field">
            <label class="field-label">Hạn nộp</label>
            <input name="deadline" class="input" type="datetime-local" value="${toInputDateTime(existing?.deadline)}" />
          </div>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-cancel-drawer>Hủy</button>
      <button type="submit" form="asg-form" class="btn btn-primary">${isEdit ? "Lưu thay đổi" : "Giao bài tập"}</button>
    `,
    onMount: (root) => {
      root.querySelector("[data-cancel-drawer]")?.addEventListener("click", closeDrawer);
      root.querySelector("#asg-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const startRaw = String(fd.get("startTime") || "");
        const deadRaw = String(fd.get("deadline") || "");
        const payload = {
          classroomId: Number(fd.get("classroomId")),
          mockExamId: String(fd.get("mockExamId")),
          title: String(fd.get("title") || "").trim(),
          maxAttempts: Number(fd.get("maxAttempts")),
          startTime: startRaw ? `${startRaw}:00` : null,
          deadline: deadRaw ? `${deadRaw}:00` : null,
        };
        try {
          if (isEdit) await apiCall("learning", `/api/classroom-assignments/${existing.id}`, { method: "PUT", body: payload });
          else await apiCall("learning", "/api/classroom-assignments", { method: "POST", body: payload });
          showToast("Đã lưu bài tập lớp.", "success");
          closeDrawer();
          await ctx.refresh();
        } catch (err) {
          showToast(err.message, "error");
        }
      });
    },
  });
}
