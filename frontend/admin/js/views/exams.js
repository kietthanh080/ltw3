// Phân hệ 5: Ngân hàng câu hỏi & Đề thi mẫu (exam-service:8083)

import { apiCall } from "../api.js";
import { store, lookupSubjectCode } from "../store.js";
import {
  closeDrawer,
  confirmAction,
  escapeHtml,
  icon,
  openDrawer,
  renderEmptyState,
  showToast,
  statusBadge,
  stripHtml,
} from "../ui.js";

export function renderExamsView(container, ctx) {
  const activeTab = store.tabs.exams || "questions";
  const { questions, mockExams } = store.data;

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Ngân hàng câu hỏi &amp; Đề thi</h1>
        <p class="page-desc">Soạn câu hỏi trắc nghiệm trực quan (không cần gõ JSON tay) và lắp ghép thành đề ôn tập / thi thử.</p>
      </div>
      <div class="page-actions">
        ${
          activeTab === "questions"
            ? `<button type="button" class="btn btn-primary" data-create-q>${icon("plus", "icon-sm")} Soạn câu hỏi</button>`
            : `<button type="button" class="btn btn-primary" data-create-me>${icon("plus", "icon-sm")} Tạo đề thi mẫu</button>`
        }
      </div>
    </div>

    <div class="tab-bar" role="tablist">
      <button type="button" class="tab-btn" role="tab" aria-selected="${activeTab === "questions"}" data-tab="questions">
        Ngân hàng câu hỏi <span class="tab-count">${questions.length}</span>
      </button>
      <button type="button" class="tab-btn" role="tab" aria-selected="${activeTab === "mock-exams"}" data-tab="mock-exams">
        Đề thi mẫu <span class="tab-count">${mockExams.length}</span>
      </button>
    </div>

    <div id="exams-tab-panel"></div>
  `;

  container.querySelectorAll("[data-tab]").forEach((btn) =>
    btn.addEventListener("click", () => {
      store.tabs.exams = btn.dataset.tab;
      ctx.render();
    })
  );

  container.querySelector("[data-create-q]")?.addEventListener("click", () => openQuestionDrawer(null, ctx));
  container.querySelector("[data-create-me]")?.addEventListener("click", () => openMockExamDrawer(null, ctx));

  const panel = document.getElementById("exams-tab-panel");
  if (activeTab === "questions") renderQuestionsTab(panel, ctx);
  else renderMockExamsTab(panel, ctx);
}

function renderQuestionsTab(panel, ctx) {
  const { questions, subjects } = store.data;
  const qText = store.filters.search.trim().toLowerCase();
  const filtered = questions.filter((item) => {
    if (store.filters.subjectId && String(item.subjectId) !== store.filters.subjectId) return false;
    if (store.filters.difficulty && item.difficulty !== store.filters.difficulty) return false;
    if (store.filters.questionType && item.type !== store.filters.questionType) return false;
    if (qText) {
      const hay = `${stripHtml(item.contentHtml)} ${item.sectionTag || ""}`.toLowerCase();
      if (!hay.includes(qText)) return false;
    }
    return true;
  });

  panel.innerHTML = `
    <section class="panel">
      <div class="table-toolbar">
        <div class="toolbar-filters">
          <div class="search-box">
            ${icon("search", "icon-sm")}
            <input type="search" class="input search-input" data-search-input placeholder="Tìm nội dung câu hỏi hoặc chuyên đề (phím /)" value="${escapeHtml(store.filters.search)}" />
          </div>
          <select class="select filter-select" data-f-subject aria-label="Lọc môn học">
            <option value="">Tất cả môn học</option>
            ${subjects.map((s) => `<option value="${s.id}" ${store.filters.subjectId === String(s.id) ? "selected" : ""}>${escapeHtml(s.code)}</option>`).join("")}
          </select>
          <select class="select filter-select" data-f-diff aria-label="Lọc độ khó">
            <option value="">Mọi độ khó</option>
            <option value="EASY" ${store.filters.difficulty === "EASY" ? "selected" : ""}>Dễ</option>
            <option value="MEDIUM" ${store.filters.difficulty === "MEDIUM" ? "selected" : ""}>Trung bình</option>
            <option value="HARD" ${store.filters.difficulty === "HARD" ? "selected" : ""}>Khó</option>
            <option value="VERY_HARD" ${store.filters.difficulty === "VERY_HARD" ? "selected" : ""}>Rất khó</option>
          </select>
          <select class="select filter-select" data-f-type aria-label="Lọc loại câu hỏi">
            <option value="">Mọi loại câu</option>
            <option value="SINGLE_CHOICE" ${store.filters.questionType === "SINGLE_CHOICE" ? "selected" : ""}>Một đáp án</option>
            <option value="MULTIPLE_CHOICE" ${store.filters.questionType === "MULTIPLE_CHOICE" ? "selected" : ""}>Nhiều đáp án</option>
            <option value="FILL_BLANK" ${store.filters.questionType === "FILL_BLANK" ? "selected" : ""}>Điền khuyết</option>
          </select>
        </div>
      </div>

      ${
        filtered.length === 0
          ? renderEmptyState({
              title: "Không tìm thấy câu hỏi nào",
              description: "Thử nới lỏng bộ lọc hoặc soạn câu hỏi mới vào ngân hàng.",
            })
          : `<div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Nội dung câu hỏi</th>
                    <th>Môn</th>
                    <th>Chuyên đề</th>
                    <th>Loại</th>
                    <th>Độ khó</th>
                    <th class="col-actions">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  ${filtered
                    .map(
                      (q) => `
                    <tr>
                      <td>
                        <div class="cell-primary cell-clamp">${escapeHtml(stripHtml(q.contentHtml))}</div>
                        <div class="cell-secondary mono">${escapeHtml(String(q.id).slice(0, 8))}…</div>
                      </td>
                      <td><span class="code-pill">${escapeHtml(lookupSubjectCode(q.subjectId))}</span></td>
                      <td>${escapeHtml(q.sectionTag || "—")}</td>
                      <td>${statusBadge(q.type)}</td>
                      <td>${statusBadge(q.difficulty)}</td>
                      <td class="col-actions">
                        <div class="row-actions">
                          <button type="button" class="btn btn-ghost btn-sm" data-edit-q="${escapeHtml(q.id)}">Sửa</button>
                          <button type="button" class="btn btn-ghost btn-icon btn-sm" data-del-q="${escapeHtml(q.id)}" aria-label="Xóa câu hỏi">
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
            </div>
            <div class="table-footer">
              <span>Hiển thị ${filtered.length} / ${questions.length} câu hỏi</span>
              <span>Nguồn: /api/questions</span>
            </div>`
      }
    </section>
  `;

  panel.querySelector("[data-search-input]")?.addEventListener("input", (e) => {
    store.filters.search = e.target.value;
    renderQuestionsTab(panel, ctx);
    const inp = panel.querySelector("[data-search-input]");
    inp?.focus();
    inp?.setSelectionRange(inp.value.length, inp.value.length);
  });
  panel.querySelector("[data-f-subject]")?.addEventListener("change", (e) => {
    store.filters.subjectId = e.target.value;
    renderQuestionsTab(panel, ctx);
  });
  panel.querySelector("[data-f-diff]")?.addEventListener("change", (e) => {
    store.filters.difficulty = e.target.value;
    renderQuestionsTab(panel, ctx);
  });
  panel.querySelector("[data-f-type]")?.addEventListener("change", (e) => {
    store.filters.questionType = e.target.value;
    renderQuestionsTab(panel, ctx);
  });

  panel.querySelectorAll("[data-edit-q]").forEach((b) =>
    b.addEventListener("click", () => {
      const q = questions.find((item) => item.id === b.dataset.editQ);
      if (q) openQuestionDrawer(q, ctx);
    })
  );
  panel.querySelectorAll("[data-del-q]").forEach((b) =>
    b.addEventListener("click", () => {
      confirmAction({
        title: "Xóa câu hỏi khỏi ngân hàng?",
        message: "Các bản ghi câu trả lời hoặc đánh dấu tham chiếu tới câu hỏi này cũng có thể bị ảnh hưởng.",
        confirmLabel: "Xóa câu hỏi",
        onConfirm: async () => {
          await apiCall("exam", `/api/questions/${b.dataset.delQ}`, { method: "DELETE" });
          showToast("Đã xóa câu hỏi.", "success");
          await ctx.refresh();
        },
      });
    })
  );
}

function parseOptions(raw) {
  try {
    const parsed = JSON.parse(raw || "[]");
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {}
  return [
    { key: "A", text: "", correct: true },
    { key: "B", text: "", correct: false },
    { key: "C", text: "", correct: false },
    { key: "D", text: "", correct: false },
  ];
}

function openQuestionDrawer(existing, ctx) {
  const { subjects } = store.data;
  const isEdit = Boolean(existing);
  const options = parseOptions(existing?.optionsJson);

  openDrawer({
    title: isEdit ? "Chỉnh sửa câu hỏi" : "Soạn câu hỏi trắc nghiệm mới",
    subtitle: "Hệ thống tự động mã hóa các phương án thành optionsJson hợp lệ",
    bodyHtml: `
      <form id="q-form" class="form-stack">
        <div class="form-grid-2">
          <div class="field">
            <label class="field-label">Môn học <span class="req">*</span></label>
            <select name="subjectId" class="select" required>
              ${subjects.map((s) => `<option value="${s.id}" ${Number(existing?.subjectId) === s.id ? "selected" : ""}>${escapeHtml(s.code)} — ${escapeHtml(s.name)}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label class="field-label">Chuyên đề (sectionTag)</label>
            <input name="sectionTag" class="input" value="${escapeHtml(existing?.sectionTag || "")}" placeholder="Spring Boot Core" />
          </div>
        </div>
        <div class="form-grid-2">
          <div class="field">
            <label class="field-label">Loại câu hỏi <span class="req">*</span></label>
            <select name="type" class="select" required>
              <option value="SINGLE_CHOICE" ${(existing?.type || "SINGLE_CHOICE") === "SINGLE_CHOICE" ? "selected" : ""}>Một đáp án đúng</option>
              <option value="MULTIPLE_CHOICE" ${existing?.type === "MULTIPLE_CHOICE" ? "selected" : ""}>Nhiều đáp án đúng</option>
              <option value="FILL_BLANK" ${existing?.type === "FILL_BLANK" ? "selected" : ""}>Điền khuyết</option>
            </select>
          </div>
          <div class="field">
            <label class="field-label">Độ khó <span class="req">*</span></label>
            <select name="difficulty" class="select">
              ${["EASY", "MEDIUM", "HARD", "VERY_HARD"].map((d) => `<option value="${d}" ${(existing?.difficulty || "MEDIUM") === d ? "selected" : ""}>${d}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="field">
          <label class="field-label">Nội dung câu hỏi <span class="req">*</span></label>
          <textarea name="contentHtml" class="textarea" required placeholder="Nhập nội dung câu hỏi...">${escapeHtml(stripHtml(existing?.contentHtml || ""))}</textarea>
        </div>

        <div class="field">
          <div style="display:flex;align-items:center;justify-content:space-between">
            <label class="field-label">Các phương án trả lời</label>
            <button type="button" class="btn btn-ghost btn-sm" id="add-opt-btn">${icon("plus", "icon-sm")} Thêm đáp án</button>
          </div>
          <div id="option-builder" class="option-list"></div>
          <span class="field-hint">Tích chọn ô "Đúng" cho phương án chính xác. Với câu Điền khuyết, giữ 1 phương án với mã ANSWER.</span>
        </div>

        <div class="field">
          <label class="field-label">Giải thích đáp án</label>
          <textarea name="explanationHtml" class="textarea" placeholder="Giải thích ngắn gọn hiển thị sau khi sinh viên nộp bài...">${escapeHtml(stripHtml(existing?.explanationHtml || ""))}</textarea>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-cancel-drawer>Hủy</button>
      <button type="submit" form="q-form" class="btn btn-primary">${isEdit ? "Lưu câu hỏi" : "Thêm câu hỏi"}</button>
    `,
    onMount: (root) => {
      const builder = root.querySelector("#option-builder");
      let currentOptions = [...options];

      const renderOptions = () => {
        builder.innerHTML = currentOptions
          .map(
            (opt, idx) => `
          <div class="option-row" data-opt-idx="${idx}">
            <input type="text" class="input mono" data-opt-key value="${escapeHtml(opt.key)}" aria-label="Mã đáp án" />
            <input type="text" class="input" data-opt-text value="${escapeHtml(opt.text)}" placeholder="Nội dung phương án..." aria-label="Nội dung đáp án" />
            <label class="checkbox-row" style="font-size:12px">
              <input type="checkbox" data-opt-correct ${opt.correct ? "checked" : ""} /> Đúng
            </label>
            <button type="button" class="btn btn-ghost btn-icon btn-sm" data-opt-remove="${idx}" aria-label="Xóa phương án" ${currentOptions.length <= 1 ? "disabled" : ""}>
              ${icon("close", "icon-sm")}
            </button>
          </div>
        `
          )
          .join("");

        builder.querySelectorAll("[data-opt-remove]").forEach((btn) =>
          btn.addEventListener("click", () => {
            syncFromDom();
            currentOptions.splice(Number(btn.dataset.optRemove), 1);
            renderOptions();
          })
        );
      };

      const syncFromDom = () => {
        currentOptions = Array.from(builder.querySelectorAll(".option-row")).map((row) => ({
          key: row.querySelector("[data-opt-key]").value.trim() || "A",
          text: row.querySelector("[data-opt-text]").value.trim(),
          correct: row.querySelector("[data-opt-correct]").checked,
        }));
      };

      renderOptions();

      root.querySelector("#add-opt-btn")?.addEventListener("click", () => {
        syncFromDom();
        const nextChar = String.fromCharCode(65 + currentOptions.length);
        currentOptions.push({ key: nextChar, text: "", correct: false });
        renderOptions();
      });

      root.querySelector("[data-cancel-drawer]")?.addEventListener("click", closeDrawer);
      root.querySelector("#q-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        syncFromDom();
        const validOptions = currentOptions.filter((o) => o.text.length > 0);
        if (validOptions.length === 0 || !validOptions.some((o) => o.correct)) {
          showToast("Cần ít nhất 1 phương án có nội dung và được đánh dấu Đúng.", "error");
          return;
        }
        const fd = new FormData(e.target);
        const content = String(fd.get("contentHtml") || "").trim();
        const expl = String(fd.get("explanationHtml") || "").trim();
        const payload = {
          subjectId: Number(fd.get("subjectId")),
          sectionTag: String(fd.get("sectionTag") || "").trim() || null,
          type: String(fd.get("type")),
          difficulty: String(fd.get("difficulty")),
          contentHtml: content.startsWith("<") ? content : `<p>${content}</p>`,
          optionsJson: JSON.stringify(validOptions),
          explanationHtml: expl ? (expl.startsWith("<") ? expl : `<p>${expl}</p>`) : null,
          createdBy: store.session?.user?.id,
        };
        try {
          if (isEdit) await apiCall("exam", `/api/questions/${existing.id}`, { method: "PUT", body: payload });
          else await apiCall("exam", "/api/questions", { method: "POST", body: payload });
          showToast("Đã lưu câu hỏi.", "success");
          closeDrawer();
          await ctx.refresh();
        } catch (err) {
          showToast(err.message, "error");
        }
      });
    },
  });
}

function renderMockExamsTab(panel, ctx) {
  const { mockExams } = store.data;
  panel.innerHTML = `
    <section class="panel">
      ${
        mockExams.length === 0
          ? renderEmptyState({ title: "Chưa có đề thi mẫu nào", description: "Tạo đề mẫu bằng cách chọn câu hỏi từ ngân hàng câu hỏi." })
          : `<div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Tên đề thi mẫu</th>
                    <th>Môn</th>
                    <th>Loại đề</th>
                    <th class="col-num">Thời lượng</th>
                    <th class="col-num">Số câu</th>
                    <th class="col-num">Điểm đạt</th>
                    <th>Phạm vi</th>
                    <th class="col-actions">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  ${mockExams
                    .map(
                      (m) => `
                    <tr>
                      <td>
                        <div class="cell-primary">${escapeHtml(m.title)}</div>
                        <div class="cell-secondary mono">${escapeHtml(String(m.id).slice(0, 8))}…</div>
                      </td>
                      <td><span class="code-pill">${escapeHtml(lookupSubjectCode(m.subjectId))}</span></td>
                      <td>${statusBadge(m.examType)}</td>
                      <td class="col-num">${m.durationMinutes} phút</td>
                      <td class="col-num">${m.totalQuestions}</td>
                      <td class="col-num mono">${Number(m.passScore ?? 5).toFixed(2)}</td>
                      <td>${m.isPublic ? statusBadge("APPROVED", "Công khai") : statusBadge("CLOSED", "Nội bộ lớp")}</td>
                      <td class="col-actions">
                        <div class="row-actions">
                          <button type="button" class="btn btn-ghost btn-sm" data-edit-me="${escapeHtml(m.id)}">Sửa</button>
                          <button type="button" class="btn btn-ghost btn-icon btn-sm" data-del-me="${escapeHtml(m.id)}" aria-label="Xóa đề thi mẫu">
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

  panel.querySelectorAll("[data-edit-me]").forEach((b) =>
    b.addEventListener("click", () => {
      const m = mockExams.find((item) => item.id === b.dataset.editMe);
      if (m) openMockExamDrawer(m, ctx);
    })
  );
  panel.querySelectorAll("[data-del-me]").forEach((b) =>
    b.addEventListener("click", () => {
      confirmAction({
        title: "Xóa đề thi mẫu?",
        message: "Xóa đề mẫu sẽ xóa các lịch thi, lượt thi và bảng xếp hạng gắn với đề này.",
        confirmLabel: "Xóa đề mẫu",
        onConfirm: async () => {
          await apiCall("exam", `/api/mock-exams/${b.dataset.delMe}`, { method: "DELETE" });
          showToast("Đã xóa đề thi mẫu.", "success");
          await ctx.refresh();
        },
      });
    })
  );
}

function openMockExamDrawer(existing, ctx) {
  const { subjects, questions } = store.data;
  const isEdit = Boolean(existing);
  let selectedIds = [];
  try {
    selectedIds = JSON.parse(existing?.questionIds || "[]");
  } catch {}
  const selectedSet = new Set(selectedIds);

  openDrawer({
    title: isEdit ? "Chỉnh sửa đề thi mẫu" : "Tạo đề thi mẫu mới",
    subtitle: "Chọn câu hỏi trực tiếp từ ngân hàng câu hỏi cùng môn",
    bodyHtml: `
      <form id="me-form" class="form-stack">
        <div class="field">
          <label class="field-label">Tiêu đề đề thi <span class="req">*</span></label>
          <input name="title" class="input" required value="${escapeHtml(existing?.title || "")}" placeholder="Đề kiểm tra cuối kỳ LTW3" />
        </div>
        <div class="form-grid-2">
          <div class="field">
            <label class="field-label">Môn học <span class="req">*</span></label>
            <select name="subjectId" id="me-subject-select" class="select" required>
              ${subjects.map((s) => `<option value="${s.id}" ${Number(existing?.subjectId || subjects[0]?.id) === s.id ? "selected" : ""}>${escapeHtml(s.code)} — ${escapeHtml(s.name)}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label class="field-label">Loại đề</label>
            <select name="examType" class="select">
              <option value="PRACTICE" ${(existing?.examType || "PRACTICE") === "PRACTICE" ? "selected" : ""}>Ôn tập (PRACTICE)</option>
              <option value="SIMULATION" ${existing?.examType === "SIMULATION" ? "selected" : ""}>Thi thử (SIMULATION)</option>
            </select>
          </div>
        </div>
        <div class="form-grid-2">
          <div class="field">
            <label class="field-label">Thời lượng (phút) <span class="req">*</span></label>
            <input name="durationMinutes" class="input tabular" type="number" min="1" required value="${existing?.durationMinutes ?? 30}" />
          </div>
          <div class="field">
            <label class="field-label">Điểm đạt (0–10) <span class="req">*</span></label>
            <input name="passScore" class="input tabular" type="number" min="0" max="10" step="0.25" required value="${existing?.passScore ?? 5}" />
          </div>
        </div>
        <label class="checkbox-row">
          <input name="isPublic" type="checkbox" ${existing ? (existing.isPublic ? "checked" : "") : "checked"} />
          <span>Công khai đề thi cho mọi sinh viên</span>
        </label>
        <div class="field">
          <label class="field-label">Chọn câu hỏi trong đề (<span id="picked-count" class="tabular">${selectedSet.size}</span> câu)</label>
          <div id="question-picker" class="question-picker"></div>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-cancel-drawer>Hủy</button>
      <button type="submit" form="me-form" class="btn btn-primary">${isEdit ? "Lưu đề thi" : "Tạo đề thi"}</button>
    `,
    onMount: (root) => {
      const picker = root.querySelector("#question-picker");
      const subSelect = root.querySelector("#me-subject-select");
      const countEl = root.querySelector("#picked-count");

      const renderPicker = () => {
        const subId = Number(subSelect.value);
        const list = questions.filter((q) => Number(q.subjectId) === subId);
        if (list.length === 0) {
          picker.innerHTML = `<div style="padding:12px" class="cell-secondary">Môn học này chưa có câu hỏi nào trong ngân hàng.</div>`;
          return;
        }
        picker.innerHTML = list
          .map(
            (q) => `
          <label class="question-picker-item">
            <input type="checkbox" value="${escapeHtml(q.id)}" ${selectedSet.has(q.id) ? "checked" : ""} />
            <div>
              <div>${escapeHtml(stripHtml(q.contentHtml))}</div>
              <div class="cell-secondary">${escapeHtml(q.sectionTag || "Chung")} · ${escapeHtml(q.difficulty)}</div>
            </div>
          </label>
        `
          )
          .join("");
        picker.querySelectorAll('input[type="checkbox"]').forEach((cb) =>
          cb.addEventListener("change", () => {
            if (cb.checked) selectedSet.add(cb.value);
            else selectedSet.delete(cb.value);
            countEl.textContent = String(selectedSet.size);
          })
        );
      };

      renderPicker();
      subSelect.addEventListener("change", renderPicker);
      root.querySelector("[data-cancel-drawer]")?.addEventListener("click", closeDrawer);

      root.querySelector("#me-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const ids = Array.from(selectedSet);
        if (ids.length === 0) {
          showToast("Vui lòng chọn ít nhất 1 câu hỏi cho đề thi.", "error");
          return;
        }
        const payload = {
          title: String(fd.get("title") || "").trim(),
          subjectId: Number(fd.get("subjectId")),
          examType: String(fd.get("examType")),
          durationMinutes: Number(fd.get("durationMinutes")),
          totalQuestions: ids.length,
          passScore: Number(fd.get("passScore")),
          isPublic: fd.get("isPublic") === "on",
          questionIds: JSON.stringify(ids),
          createdBy: store.session?.user?.id,
        };
        try {
          if (isEdit) await apiCall("exam", `/api/mock-exams/${existing.id}`, { method: "PUT", body: payload });
          else await apiCall("exam", "/api/mock-exams", { method: "POST", body: payload });
          showToast("Đã lưu đề thi mẫu.", "success");
          closeDrawer();
          await ctx.refresh();
        } catch (err) {
          showToast(err.message, "error");
        }
      });
    },
  });
}
