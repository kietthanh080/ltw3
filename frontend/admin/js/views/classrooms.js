// Phân hệ 3: Quản lý Môn học, Lớp học & Thành viên lớp (classroom-learning-service:8082)

import { apiCall } from "../api.js";
import {
  store,
  lookupSubjectName,
  lookupSubjectCode,
  lookupUserShort,
  lookupClassroomName,
} from "../store.js";
import {
  closeDrawer,
  confirmAction,
  copyToClipboard,
  escapeHtml,
  formatDateTime,
  icon,
  openDrawer,
  progressBar,
  renderEmptyState,
  showToast,
  statusBadge,
} from "../ui.js";

export function renderClassroomsView(container, ctx) {
  const activeTab = store.tabs.classrooms || "classrooms";
  const { classrooms, subjects, classroomMembers } = store.data;
  const pendingCount = classroomMembers.filter((m) => m.status === "PENDING").length;

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Môn học &amp; Lớp học</h1>
        <p class="page-desc">Quản lý danh mục môn học, mã tham gia lớp (<span class="mono">joinCode</span>) và duyệt danh sách sinh viên.</p>
      </div>
      <div class="page-actions">
        ${
          activeTab === "classrooms"
            ? `<button type="button" class="btn btn-primary" data-create-classroom>${icon("plus", "icon-sm")} Tạo lớp học</button>`
            : activeTab === "subjects"
            ? `<button type="button" class="btn btn-primary" data-create-subject>${icon("plus", "icon-sm")} Thêm môn học</button>`
            : `<button type="button" class="btn btn-primary" data-create-member>${icon("plus", "icon-sm")} Thêm sinh viên vào lớp</button>`
        }
      </div>
    </div>

    <div class="tab-bar" role="tablist">
      <button type="button" class="tab-btn" role="tab" aria-selected="${activeTab === "classrooms"}" data-tab="classrooms">
        Lớp học <span class="tab-count">${classrooms.length}</span>
      </button>
      <button type="button" class="tab-btn" role="tab" aria-selected="${activeTab === "subjects"}" data-tab="subjects">
        Môn học <span class="tab-count">${subjects.length}</span>
      </button>
      <button type="button" class="tab-btn" role="tab" aria-selected="${activeTab === "members"}" data-tab="members">
        Thành viên lớp <span class="tab-count">${classroomMembers.length}${pendingCount ? ` · ${pendingCount} chờ` : ""}</span>
      </button>
    </div>

    <div id="classrooms-tab-panel"></div>
  `;

  container.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      store.tabs.classrooms = btn.dataset.tab;
      ctx.render();
    });
  });

  container.querySelector("[data-create-classroom]")?.addEventListener("click", () => openClassroomDrawer(null, ctx));
  container.querySelector("[data-create-subject]")?.addEventListener("click", () => openSubjectDrawer(null, ctx));
  container.querySelector("[data-create-member]")?.addEventListener("click", () => openMemberDrawer(ctx));

  const panel = document.getElementById("classrooms-tab-panel");
  if (activeTab === "classrooms") renderClassroomsTab(panel, ctx);
  else if (activeTab === "subjects") renderSubjectsTab(panel, ctx);
  else renderMembersTab(panel, ctx);
}

function renderClassroomsTab(panel, ctx) {
  const { classrooms, subjects, classroomMembers } = store.data;
  const q = store.filters.search.trim().toLowerCase();
  const filtered = classrooms.filter((c) => {
    if (store.filters.subjectId && String(c.subjectId) !== store.filters.subjectId) return false;
    if (q) {
      const hay = `${c.name} ${c.joinCode} ${lookupSubjectName(c.subjectId)}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  panel.innerHTML = `
    <section class="panel">
      <div class="table-toolbar">
        <div class="toolbar-filters">
          <div class="search-box">
            ${icon("search", "icon-sm")}
            <input type="search" class="input search-input" data-search-input placeholder="Tìm theo tên lớp hoặc joinCode (phím /)" value="${escapeHtml(store.filters.search)}" />
          </div>
          <select class="select filter-select" data-filter-subject aria-label="Lọc theo môn học">
            <option value="">Tất cả môn học</option>
            ${subjects.map((s) => `<option value="${s.id}" ${store.filters.subjectId === String(s.id) ? "selected" : ""}>${escapeHtml(s.code)} — ${escapeHtml(s.name)}</option>`).join("")}
          </select>
        </div>
      </div>

      ${
        filtered.length === 0
          ? renderEmptyState({
              title: "Chưa có lớp học nào khớp bộ lọc",
              description: "Tạo lớp học mới hoặc xóa điều kiện tìm kiếm để xem toàn bộ danh sách.",
            })
          : `<div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Tên lớp học</th>
                    <th>Môn học</th>
                    <th>Giảng viên</th>
                    <th>Mã tham gia</th>
                    <th class="col-num">Sinh viên</th>
                    <th>Trạng thái</th>
                    <th class="col-actions">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  ${filtered
                    .map((c) => {
                      const approved = classroomMembers.filter((m) => m.classroomId === c.id && m.status === "APPROVED").length;
                      const pending = classroomMembers.filter((m) => m.classroomId === c.id && m.status === "PENDING").length;
                      return `
                        <tr>
                          <td>
                            <div class="cell-primary">${escapeHtml(c.name)}</div>
                            <div class="cell-secondary cell-clamp">${escapeHtml(c.description || "Không có mô tả")}</div>
                          </td>
                          <td><span class="code-pill">${escapeHtml(lookupSubjectCode(c.subjectId))}</span></td>
                          <td>${escapeHtml(lookupUserShort(c.teacherId))}</td>
                          <td>
                            <span class="code-pill">
                              ${escapeHtml(c.joinCode)}
                              <button type="button" class="code-copy-btn" data-copy-code="${escapeHtml(c.joinCode)}" title="Sao chép mã tham gia" aria-label="Sao chép mã ${escapeHtml(c.joinCode)}">
                                ${icon("copy", "icon-sm")}
                              </button>
                            </span>
                          </td>
                          <td class="col-num">
                            ${approved}${pending > 0 ? ` <span class="badge badge-warning">+${pending} chờ</span>` : ""}
                          </td>
                          <td>${c.isActive !== false ? statusBadge("APPROVED", "Đang mở") : statusBadge("CLOSED", "Đã đóng")}</td>
                          <td class="col-actions">
                            <div class="row-actions">
                              <button type="button" class="btn btn-secondary btn-sm" data-overview-class="${c.id}">Tổng quan</button>
                              <button type="button" class="btn btn-ghost btn-sm" data-edit-class="${c.id}">Sửa</button>
                              <button type="button" class="btn btn-ghost btn-icon btn-sm" data-del-class="${c.id}" aria-label="Xóa lớp học">
                                ${icon("trash", "icon-sm")}
                              </button>
                            </div>
                          </td>
                        </tr>
                      `;
                    })
                    .join("")}
                </tbody>
              </table>
            </div>
            <div class="table-footer">
              <span>Hiển thị ${filtered.length} / ${classrooms.length} lớp học</span>
              <span>Nguồn: /api/classrooms</span>
            </div>`
      }
    </section>
  `;

  panel.querySelector("[data-search-input]")?.addEventListener("input", (e) => {
    store.filters.search = e.target.value;
    renderClassroomsTab(panel, ctx);
    const inp = panel.querySelector("[data-search-input]");
    inp?.focus();
    inp?.setSelectionRange(inp.value.length, inp.value.length);
  });
  panel.querySelector("[data-filter-subject]")?.addEventListener("change", (e) => {
    store.filters.subjectId = e.target.value;
    renderClassroomsTab(panel, ctx);
  });
  panel.querySelectorAll("[data-copy-code]").forEach((btn) =>
    btn.addEventListener("click", () => copyToClipboard(btn.dataset.copyCode, "Đã sao chép mã lớp"))
  );
  panel.querySelectorAll("[data-overview-class]").forEach((btn) =>
    btn.addEventListener("click", () => openClassroomOverviewDrawer(Number(btn.dataset.overviewClass)))
  );
  panel.querySelectorAll("[data-edit-class]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const cls = classrooms.find((c) => String(c.id) === btn.dataset.editClass);
      if (cls) openClassroomDrawer(cls, ctx);
    })
  );
  panel.querySelectorAll("[data-del-class]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const cls = classrooms.find((c) => String(c.id) === btn.dataset.delClass);
      if (!cls) return;
      confirmAction({
        title: `Xóa lớp "${cls.name}"?`,
        message: "Xóa lớp học sẽ xóa theo các chương học, bài học, lịch học, bài tập và danh sách thành viên thuộc lớp này.",
        confirmLabel: "Xóa lớp học",
        onConfirm: async () => {
          await apiCall("learning", `/api/classrooms/${cls.id}`, { method: "DELETE" });
          showToast(`Đã xóa lớp ${cls.name}.`, "success");
          await ctx.refresh();
        },
      });
    })
  );
}

async function openClassroomOverviewDrawer(classroomId) {
  openDrawer({
    title: "Đang tải tổng quan lớp học...",
    bodyHtml: `<div class="form-stack"><div class="skeleton-line" style="width: 60%"></div><div class="skeleton-line" style="width: 90%"></div></div>`,
  });
  try {
    const ov = await apiCall("learning", `/api/classrooms/${classroomId}/overview`);
    const cls = ov.classroom;
    const sections = ov.sections || [];
    const schedules = ov.schedules || [];
    const assignments = ov.assignments || [];
    openDrawer({
      title: cls.name,
      subtitle: `${ov.subject ? `${ov.subject.code} — ${ov.subject.name}` : ""} · Mã lớp ${cls.joinCode}`,
      bodyHtml: `
        <div class="kv-list">
          <div>
            <div class="kv-item-label">Giảng viên phụ trách</div>
            <div class="kv-item-value">${escapeHtml(lookupUserShort(cls.teacherId))}</div>
          </div>
          <div>
            <div class="kv-item-label">Thành viên đã duyệt</div>
            <div class="kv-item-value tabular">${ov.approvedMemberCount ?? 0} sinh viên</div>
          </div>
          <div>
            <div class="kv-item-label">Số chương / bài học</div>
            <div class="kv-item-value tabular">${sections.length} chương · ${sections.reduce((s, item) => s + (item.lessons?.length || 0), 0)} bài</div>
          </div>
          <div>
            <div class="kv-item-label">Lịch học &amp; Bài tập</div>
            <div class="kv-item-value tabular">${schedules.length} buổi · ${assignments.length} bài tập</div>
          </div>
        </div>

        <div class="drawer-section-title">Cây chương trình học</div>
        ${
          sections.length === 0
            ? `<p class="cell-secondary">Chưa có chương học nào.</p>`
            : sections
                .map(
                  (item) => `
              <div class="answer-item">
                <div class="cell-primary">${escapeHtml(item.section.title)}</div>
                <div class="cell-secondary">
                  ${
                    item.lessons?.length
                      ? item.lessons.map((l) => `• ${escapeHtml(l.title)}`).join("<br/>")
                      : "Chưa có bài học"
                  }
                </div>
              </div>
            `
                )
                .join("")
        }

        <div class="drawer-section-title">Bài tập đã giao (${assignments.length})</div>
        ${
          assignments.length === 0
            ? `<p class="cell-secondary">Chưa có bài tập nào.</p>`
            : assignments
                .map(
                  (a) => `
              <div class="answer-item">
                <div class="cell-primary">${escapeHtml(a.title)}</div>
                <div class="cell-secondary tabular">Hạn nộp: ${formatDateTime(a.deadline)} · Tối đa ${a.maxAttempts} lượt</div>
              </div>
            `
                )
                .join("")
        }
      `,
      footerHtml: `<button type="button" class="btn btn-secondary" data-close-ov>Đóng</button>`,
      onMount: (root) => root.querySelector("[data-close-ov]")?.addEventListener("click", closeDrawer),
    });
  } catch (err) {
    closeDrawer();
    showToast(err.message, "error");
  }
}

function openClassroomDrawer(existing, ctx) {
  const { subjects, users } = store.data;
  const teachers = users.filter((u) => u.roleName === "TEACHER" || u.roleName === "ADMIN");
  const isEdit = Boolean(existing);

  openDrawer({
    title: isEdit ? `Chỉnh sửa lớp "${existing.name}"` : "Tạo lớp học mới",
    subtitle: "Mã tham gia joinCode dài 4–10 ký tự chữ hoặc số (không khoảng trắng)",
    bodyHtml: `
      <form id="classroom-form" class="form-stack">
        <div class="field">
          <label class="field-label">Tên lớp học <span class="req">*</span></label>
          <input name="name" class="input" required value="${escapeHtml(existing?.name || "")}" placeholder="LTW3 - Nhóm 03" />
        </div>
        <div class="form-grid-2">
          <div class="field">
            <label class="field-label">Môn học <span class="req">*</span></label>
            <select name="subjectId" class="select" required>
              ${subjects.map((s) => `<option value="${s.id}" ${Number(existing?.subjectId) === s.id ? "selected" : ""}>${escapeHtml(s.code)} — ${escapeHtml(s.name)}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label class="field-label">Giảng viên <span class="req">*</span></label>
            <select name="teacherId" class="select" required>
              ${teachers.map((t) => `<option value="${t.id}" ${Number(existing?.teacherId || store.session?.user?.id) === t.id ? "selected" : ""}>${escapeHtml(t.fullName)}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="field">
          <label class="field-label">Mã tham gia lớp (joinCode) <span class="req">*</span></label>
          <input name="joinCode" class="input mono" required pattern="[A-Za-z0-9]{4,10}" value="${escapeHtml(existing?.joinCode || "")}" placeholder="LTW303" />
        </div>
        <div class="field">
          <label class="field-label">Mô tả lớp học</label>
          <textarea name="description" class="textarea">${escapeHtml(existing?.description || "")}</textarea>
        </div>
        <label class="checkbox-row">
          <input name="isActive" type="checkbox" ${existing ? (existing.isActive !== false ? "checked" : "") : "checked"} />
          <span>Mở lớp cho sinh viên tham gia</span>
        </label>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-cancel-drawer>Hủy</button>
      <button type="submit" form="classroom-form" class="btn btn-primary">${isEdit ? "Lưu thay đổi" : "Tạo lớp học"}</button>
    `,
    onMount: (root) => {
      root.querySelector("[data-cancel-drawer]")?.addEventListener("click", closeDrawer);
      root.querySelector("#classroom-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const payload = {
          name: String(fd.get("name") || "").trim(),
          subjectId: Number(fd.get("subjectId")),
          teacherId: Number(fd.get("teacherId")),
          joinCode: String(fd.get("joinCode") || "").trim().toUpperCase(),
          description: String(fd.get("description") || "").trim(),
          isActive: fd.get("isActive") === "on",
        };
        try {
          if (isEdit) {
            await apiCall("learning", `/api/classrooms/${existing.id}`, { method: "PUT", body: payload });
            showToast("Đã cập nhật lớp học.", "success");
          } else {
            await apiCall("learning", "/api/classrooms", { method: "POST", body: payload });
            showToast("Đã tạo lớp học mới.", "success");
          }
          closeDrawer();
          await ctx.refresh();
        } catch (err) {
          showToast(err.message, "error");
        }
      });
    },
  });
}

function renderSubjectsTab(panel, ctx) {
  const { subjects, classrooms } = store.data;
  panel.innerHTML = `
    <section class="panel">
      ${
        subjects.length === 0
          ? renderEmptyState({
              title: "Chưa có môn học nào",
              description: "Thêm môn học đầu tiên để bắt đầu mở lớp và biên soạn ngân hàng câu hỏi.",
            })
          : `<div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Mã môn</th>
                    <th>Tên môn học</th>
                    <th>Mô tả</th>
                    <th class="col-num">Số lớp</th>
                    <th class="col-actions">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  ${subjects
                    .map(
                      (s) => `
                    <tr>
                      <td><span class="code-pill">${escapeHtml(s.code)}</span></td>
                      <td class="cell-primary">${escapeHtml(s.name)}</td>
                      <td><div class="cell-secondary cell-clamp">${escapeHtml(s.description || "—")}</div></td>
                      <td class="col-num">${classrooms.filter((c) => c.subjectId === s.id).length}</td>
                      <td class="col-actions">
                        <div class="row-actions">
                          <button type="button" class="btn btn-ghost btn-sm" data-edit-sub="${s.id}">Sửa</button>
                          <button type="button" class="btn btn-ghost btn-icon btn-sm" data-del-sub="${s.id}" aria-label="Xóa môn học">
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

  panel.querySelectorAll("[data-edit-sub]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const sub = subjects.find((s) => String(s.id) === btn.dataset.editSub);
      if (sub) openSubjectDrawer(sub, ctx);
    })
  );
  panel.querySelectorAll("[data-del-sub]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const sub = subjects.find((s) => String(s.id) === btn.dataset.delSub);
      if (!sub) return;
      confirmAction({
        title: `Xóa môn học ${sub.code}?`,
        message: `Chỉ xóa được môn "${sub.name}" khi không còn lớp học nào tham chiếu.`,
        confirmLabel: "Xóa môn học",
        onConfirm: async () => {
          await apiCall("learning", `/api/subjects/${sub.id}`, { method: "DELETE" });
          showToast(`Đã xóa môn ${sub.code}.`, "success");
          await ctx.refresh();
        },
      });
    })
  );
}

function openSubjectDrawer(existing, ctx) {
  const isEdit = Boolean(existing);
  openDrawer({
    title: isEdit ? `Chỉnh sửa môn ${existing.code}` : "Thêm môn học mới",
    subtitle: "Mã môn gồm 2–50 ký tự chữ, số, dấu gạch dưới hoặc gạch ngang",
    bodyHtml: `
      <form id="subject-form" class="form-stack">
        <div class="field">
          <label class="field-label">Mã môn học <span class="req">*</span></label>
          <input name="code" class="input mono" required pattern="[A-Za-z0-9_-]{2,50}" value="${escapeHtml(existing?.code || "")}" placeholder="WEB302" />
        </div>
        <div class="field">
          <label class="field-label">Tên môn học <span class="req">*</span></label>
          <input name="name" class="input" required value="${escapeHtml(existing?.name || "")}" placeholder="Kiến trúc Microservices" />
        </div>
        <div class="field">
          <label class="field-label">Mô tả học phần</label>
          <textarea name="description" class="textarea">${escapeHtml(existing?.description || "")}</textarea>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-cancel-drawer>Hủy</button>
      <button type="submit" form="subject-form" class="btn btn-primary">${isEdit ? "Lưu thay đổi" : "Thêm môn học"}</button>
    `,
    onMount: (root) => {
      root.querySelector("[data-cancel-drawer]")?.addEventListener("click", closeDrawer);
      root.querySelector("#subject-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const payload = {
          code: String(fd.get("code") || "").trim().toUpperCase(),
          name: String(fd.get("name") || "").trim(),
          description: String(fd.get("description") || "").trim(),
        };
        try {
          if (isEdit) {
            await apiCall("learning", `/api/subjects/${existing.id}`, { method: "PUT", body: payload });
          } else {
            await apiCall("learning", "/api/subjects", { method: "POST", body: payload });
          }
          showToast("Đã lưu môn học.", "success");
          closeDrawer();
          await ctx.refresh();
        } catch (err) {
          showToast(err.message, "error");
        }
      });
    },
  });
}

function renderMembersTab(panel, ctx) {
  const { classroomMembers, classrooms } = store.data;
  const filtered = classroomMembers.filter((m) => {
    if (store.filters.classroomId && String(m.classroomId) !== store.filters.classroomId) return false;
    if (store.filters.memberStatus && m.status !== store.filters.memberStatus) return false;
    return true;
  });

  panel.innerHTML = `
    <section class="panel">
      <div class="table-toolbar">
        <div class="toolbar-filters">
          <select class="select filter-select" data-filter-class aria-label="Lọc theo lớp">
            <option value="">Tất cả lớp học</option>
            ${classrooms.map((c) => `<option value="${c.id}" ${store.filters.classroomId === String(c.id) ? "selected" : ""}>${escapeHtml(c.name)}</option>`).join("")}
          </select>
          <select class="select filter-select" data-filter-mstatus aria-label="Lọc trạng thái duyệt">
            <option value="">Mọi trạng thái</option>
            <option value="PENDING" ${store.filters.memberStatus === "PENDING" ? "selected" : ""}>Chờ duyệt (PENDING)</option>
            <option value="APPROVED" ${store.filters.memberStatus === "APPROVED" ? "selected" : ""}>Đã duyệt (APPROVED)</option>
            <option value="BLOCKED" ${store.filters.memberStatus === "BLOCKED" ? "selected" : ""}>Đã chặn (BLOCKED)</option>
          </select>
        </div>
      </div>

      ${
        filtered.length === 0
          ? renderEmptyState({
              title: "Không có thành viên nào khớp bộ lọc",
              description: "Thử chọn lớp khác hoặc chuyển bộ lọc trạng thái về tất cả.",
            })
          : `<div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Sinh viên</th>
                    <th>Lớp học</th>
                    <th>Trạng thái</th>
                    <th>Tiến độ học</th>
                    <th>Ngày tham gia</th>
                    <th class="col-actions">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  ${filtered
                    .map(
                      (m) => `
                    <tr>
                      <td class="cell-primary">${escapeHtml(lookupUserShort(m.studentId))}</td>
                      <td>${escapeHtml(lookupClassroomName(m.classroomId))}</td>
                      <td>${statusBadge(m.status)}</td>
                      <td>${progressBar(m.progressPercent)}</td>
                      <td class="tabular">${formatDateTime(m.joinedAt)}</td>
                      <td class="col-actions">
                        <div class="row-actions">
                          ${
                            m.status !== "APPROVED"
                              ? `<button type="button" class="btn btn-success-soft btn-sm" data-set-mstatus="APPROVED" data-mid="${m.id}">Duyệt vào lớp</button>`
                              : ""
                          }
                          ${
                            m.status !== "BLOCKED"
                              ? `<button type="button" class="btn btn-ghost btn-sm" data-set-mstatus="BLOCKED" data-mid="${m.id}">Chặn</button>`
                              : ""
                          }
                          <button type="button" class="btn btn-ghost btn-icon btn-sm" data-del-member="${m.id}" aria-label="Xóa thành viên khỏi lớp">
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

  panel.querySelector("[data-filter-class]")?.addEventListener("change", (e) => {
    store.filters.classroomId = e.target.value;
    renderMembersTab(panel, ctx);
  });
  panel.querySelector("[data-filter-mstatus]")?.addEventListener("change", (e) => {
    store.filters.memberStatus = e.target.value;
    renderMembersTab(panel, ctx);
  });
  panel.querySelectorAll("[data-set-mstatus]").forEach((btn) =>
    btn.addEventListener("click", async () => {
      try {
        await apiCall("learning", `/api/classroom-members/${btn.dataset.mid}/status`, {
          method: "PATCH",
          body: { status: btn.dataset.setMstatus },
        });
        showToast("Đã cập nhật trạng thái thành viên.", "success");
        await ctx.refresh();
      } catch (err) {
        showToast(err.message, "error");
      }
    })
  );
  panel.querySelectorAll("[data-del-member]").forEach((btn) =>
    btn.addEventListener("click", () => {
      confirmAction({
        title: "Xóa sinh viên khỏi lớp?",
        message: "Sinh viên sẽ không còn quyền truy cập tài liệu và bài tập của lớp này.",
        confirmLabel: "Xóa khỏi lớp",
        onConfirm: async () => {
          await apiCall("learning", `/api/classroom-members/${btn.dataset.delMember}`, { method: "DELETE" });
          showToast("Đã xóa thành viên khỏi lớp.", "success");
          await ctx.refresh();
        },
      });
    })
  );
}

function openMemberDrawer(ctx) {
  const { classrooms, users } = store.data;
  const students = users.filter((u) => u.roleName === "STUDENT");
  openDrawer({
    title: "Thêm sinh viên vào lớp học",
    subtitle: "Giảng viên/ADMIN có thể thêm trực tiếp sinh viên ở trạng thái APPROVED",
    bodyHtml: `
      <form id="member-form" class="form-stack">
        <div class="field">
          <label class="field-label">Lớp học <span class="req">*</span></label>
          <select name="classroomId" class="select" required>
            ${classrooms.map((c) => `<option value="${c.id}">${escapeHtml(c.name)} (${escapeHtml(c.joinCode)})</option>`).join("")}
          </select>
        </div>
        <div class="field">
          <label class="field-label">Sinh viên <span class="req">*</span></label>
          <select name="studentId" class="select" required>
            ${students.map((s) => `<option value="${s.id}">${escapeHtml(s.fullName)} (@${escapeHtml(s.username)})</option>`).join("")}
          </select>
        </div>
        <div class="field">
          <label class="field-label">Trạng thái ban đầu</label>
          <select name="status" class="select">
            <option value="APPROVED" selected>Đã duyệt (APPROVED)</option>
            <option value="PENDING">Chờ duyệt (PENDING)</option>
          </select>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-cancel-drawer>Hủy</button>
      <button type="submit" form="member-form" class="btn btn-primary">Thêm vào lớp</button>
    `,
    onMount: (root) => {
      root.querySelector("[data-cancel-drawer]")?.addEventListener("click", closeDrawer);
      root.querySelector("#member-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        try {
          await apiCall("learning", "/api/classroom-members", {
            method: "POST",
            body: {
              classroomId: Number(fd.get("classroomId")),
              studentId: Number(fd.get("studentId")),
              status: fd.get("status"),
              progressPercent: 0,
            },
          });
          showToast("Đã thêm sinh viên vào lớp.", "success");
          closeDrawer();
          await ctx.refresh();
        } catch (err) {
          showToast(err.message, "error");
        }
      });
    },
  });
}
