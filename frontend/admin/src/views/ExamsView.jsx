// Phân hệ 5: Ngân hàng câu hỏi (Option Builder trực quan) & Đề thi mẫu (exam-service:8083)

import { useState } from "react";
import { Icon } from "../components/Icons.jsx";
import { CodePill, Drawer, EmptyState, StatusBadge } from "../components/Primitives.jsx";
import { parseQuestionOptions, stripHtml } from "../lib/formatters.js";

function QuestionFormDrawer({ open, existing, subjects, userId, api, onClose, onSaved, showToast }) {
  const isEdit = Boolean(existing);
  const [subjectId, setSubjectId] = useState(String(existing?.subjectId || subjects[0]?.id || ""));
  const [sectionTag, setSectionTag] = useState(existing?.sectionTag || "");
  const [type, setType] = useState(existing?.type || "SINGLE_CHOICE");
  const [difficulty, setDifficulty] = useState(existing?.difficulty || "MEDIUM");
  const [contentHtml, setContentHtml] = useState(stripHtml(existing?.contentHtml || ""));
  const [explanationHtml, setExplanationHtml] = useState(stripHtml(existing?.explanationHtml || ""));
  const [options, setOptions] = useState(() => parseQuestionOptions(existing?.optionsJson));
  const [saving, setSaving] = useState(false);

  const updateOption = (index, patch) => {
    setOptions((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };

  const addOption = () => {
    setOptions((prev) => [...prev, { key: String.fromCharCode(65 + prev.length), text: "", correct: false }]);
  };

  const removeOption = (index) => {
    setOptions((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validOptions = options.filter((o) => o.text.trim().length > 0);
    if (validOptions.length === 0 || !validOptions.some((o) => o.correct)) {
      showToast("Cần ít nhất 1 phương án có nội dung và được đánh dấu Đúng.", "error");
      return;
    }
    setSaving(true);
    const content = contentHtml.trim();
    const expl = explanationHtml.trim();
    const payload = {
      subjectId: Number(subjectId),
      sectionTag: sectionTag.trim() || null,
      type,
      difficulty,
      contentHtml: content.startsWith("<") ? content : `<p>${content}</p>`,
      optionsJson: JSON.stringify(validOptions.map((o) => ({ key: o.key.trim() || "A", text: o.text.trim(), correct: Boolean(o.correct) }))),
      explanationHtml: expl ? (expl.startsWith("<") ? expl : `<p>${expl}</p>`) : null,
      createdBy: userId,
    };
    try {
      if (isEdit) await api.apiCall("exam", `/api/questions/${existing.id}`, { method: "PUT", body: payload });
      else await api.apiCall("exam", "/api/questions", { method: "POST", body: payload });
      showToast("Đã lưu câu hỏi.", "success");
      onClose();
      await onSaved();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      open={open}
      title={isEdit ? "Chỉnh sửa câu hỏi" : "Soạn câu hỏi trắc nghiệm mới"}
      subtitle="Hệ thống tự động mã hóa các phương án thành optionsJson hợp lệ"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Hủy</button>
          <button type="submit" form="q-form" className="btn btn-primary" disabled={saving}>
            {saving ? "Đang lưu..." : isEdit ? "Lưu câu hỏi" : "Thêm câu hỏi"}
          </button>
        </>
      }
    >
      <form id="q-form" className="form-stack" onSubmit={handleSubmit}>
        <div className="form-grid-2">
          <div className="field">
            <label className="field-label">Môn học <span className="req">*</span></label>
            <select className="select" required value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label className="field-label">Chuyên đề (sectionTag)</label>
            <input className="input" value={sectionTag} onChange={(e) => setSectionTag(e.target.value)} placeholder="Spring Boot Core" />
          </div>
        </div>
        <div className="form-grid-2">
          <div className="field">
            <label className="field-label">Loại câu hỏi <span className="req">*</span></label>
            <select className="select" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="SINGLE_CHOICE">Một đáp án đúng</option>
              <option value="MULTIPLE_CHOICE">Nhiều đáp án đúng</option>
              <option value="FILL_BLANK">Điền khuyết</option>
            </select>
          </div>
          <div className="field">
            <label className="field-label">Độ khó <span className="req">*</span></label>
            <select className="select" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
              {["EASY", "MEDIUM", "HARD", "VERY_HARD"].map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
        </div>
        <div className="field">
          <label className="field-label">Nội dung câu hỏi <span className="req">*</span></label>
          <textarea className="textarea" required value={contentHtml} onChange={(e) => setContentHtml(e.target.value)} placeholder="Nhập nội dung câu hỏi..." />
        </div>

        <div className="field">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <label className="field-label">Các phương án trả lời</label>
            <button type="button" className="btn btn-ghost btn-sm" onClick={addOption}>
              <Icon name="plus" size="sm" /> Thêm đáp án
            </button>
          </div>
          <div className="option-list">
            {options.map((opt, idx) => (
              <div className="option-row" key={idx}>
                <input
                  type="text"
                  className="input mono"
                  value={opt.key}
                  onChange={(e) => updateOption(idx, { key: e.target.value })}
                  aria-label="Mã đáp án"
                />
                <input
                  type="text"
                  className="input"
                  value={opt.text}
                  onChange={(e) => updateOption(idx, { text: e.target.value })}
                  placeholder="Nội dung phương án..."
                  aria-label="Nội dung đáp án"
                />
                <label className="checkbox-row" style={{ fontSize: 12 }}>
                  <input type="checkbox" checked={Boolean(opt.correct)} onChange={(e) => updateOption(idx, { correct: e.target.checked })} />
                  Đúng
                </label>
                <button
                  type="button"
                  className="btn btn-ghost btn-icon btn-sm"
                  disabled={options.length <= 1}
                  onClick={() => removeOption(idx)}
                  aria-label="Xóa phương án"
                >
                  <Icon name="close" size="sm" />
                </button>
              </div>
            ))}
          </div>
          <span className="field-hint">Tích chọn ô "Đúng" cho phương án chính xác. Với câu Điền khuyết, giữ 1 phương án với mã ANSWER.</span>
        </div>

        <div className="field">
          <label className="field-label">Giải thích đáp án</label>
          <textarea className="textarea" value={explanationHtml} onChange={(e) => setExplanationHtml(e.target.value)} placeholder="Giải thích hiển thị sau khi sinh viên nộp bài..." />
        </div>
      </form>
    </Drawer>
  );
}

function MockExamFormDrawer({ open, existing, subjects, questions, userId, api, onClose, onSaved, showToast }) {
  const isEdit = Boolean(existing);
  const [title, setTitle] = useState(existing?.title || "");
  const [subjectId, setSubjectId] = useState(String(existing?.subjectId || subjects[0]?.id || ""));
  const [examType, setExamType] = useState(existing?.examType || "PRACTICE");
  const [durationMinutes, setDurationMinutes] = useState(String(existing?.durationMinutes ?? 30));
  const [passScore, setPassScore] = useState(String(existing?.passScore ?? 5));
  const [isPublic, setIsPublic] = useState(existing ? Boolean(existing.isPublic) : true);
  const [selectedIds, setSelectedIds] = useState(() => {
    try {
      const parsed = JSON.parse(existing?.questionIds || "[]");
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch {
      return new Set();
    }
  });
  const [saving, setSaving] = useState(false);

  const subjectQuestions = questions.filter((q) => String(q.subjectId) === subjectId);

  const toggleQuestion = (qId) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(qId)) next.delete(qId);
      else next.add(qId);
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const ids = Array.from(selectedIds);
    if (ids.length === 0) {
      showToast("Vui lòng chọn ít nhất 1 câu hỏi cho đề thi.", "error");
      return;
    }
    setSaving(true);
    const payload = {
      title: title.trim(),
      subjectId: Number(subjectId),
      examType,
      durationMinutes: Number(durationMinutes),
      totalQuestions: ids.length,
      passScore: Number(passScore),
      isPublic,
      questionIds: JSON.stringify(ids),
      createdBy: userId,
    };
    try {
      if (isEdit) await api.apiCall("exam", `/api/mock-exams/${existing.id}`, { method: "PUT", body: payload });
      else await api.apiCall("exam", "/api/mock-exams", { method: "POST", body: payload });
      showToast("Đã lưu đề thi mẫu.", "success");
      onClose();
      await onSaved();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      open={open}
      title={isEdit ? "Chỉnh sửa đề thi mẫu" : "Tạo đề thi mẫu mới"}
      subtitle="Chọn câu hỏi trực tiếp từ ngân hàng câu hỏi cùng môn"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Hủy</button>
          <button type="submit" form="me-form" className="btn btn-primary" disabled={saving}>
            {saving ? "Đang lưu..." : isEdit ? "Lưu đề thi" : "Tạo đề thi"}
          </button>
        </>
      }
    >
      <form id="me-form" className="form-stack" onSubmit={handleSubmit}>
        <div className="field">
          <label className="field-label">Tiêu đề đề thi <span className="req">*</span></label>
          <input className="input" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Đề kiểm tra cuối kỳ LTW3" />
        </div>
        <div className="form-grid-2">
          <div className="field">
            <label className="field-label">Môn học <span className="req">*</span></label>
            <select className="select" required value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label className="field-label">Loại đề</label>
            <select className="select" value={examType} onChange={(e) => setExamType(e.target.value)}>
              <option value="PRACTICE">Ôn tập (PRACTICE)</option>
              <option value="SIMULATION">Thi thử (SIMULATION)</option>
            </select>
          </div>
        </div>
        <div className="form-grid-2">
          <div className="field">
            <label className="field-label">Thời lượng (phút) <span className="req">*</span></label>
            <input className="input tabular" type="number" min="1" required value={durationMinutes} onChange={(e) => setDurationMinutes(e.target.value)} />
          </div>
          <div className="field">
            <label className="field-label">Điểm đạt (0–10) <span className="req">*</span></label>
            <input className="input tabular" type="number" min="0" max="10" step="0.25" required value={passScore} onChange={(e) => setPassScore(e.target.value)} />
          </div>
        </div>
        <label className="checkbox-row">
          <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
          <span>Công khai đề thi cho mọi sinh viên</span>
        </label>
        <div className="field">
          <label className="field-label">Chọn câu hỏi trong đề (<span className="tabular">{selectedIds.size}</span> câu)</label>
          <div className="question-picker">
            {subjectQuestions.length === 0 ? (
              <div style={{ padding: 12 }} className="cell-secondary">Môn học này chưa có câu hỏi nào trong ngân hàng.</div>
            ) : (
              subjectQuestions.map((q) => (
                <label className="question-picker-item" key={q.id}>
                  <input type="checkbox" checked={selectedIds.has(q.id)} onChange={() => toggleQuestion(q.id)} />
                  <div>
                    <div>{stripHtml(q.contentHtml)}</div>
                    <div className="cell-secondary">{q.sectionTag || "Chung"} · {q.difficulty}</div>
                  </div>
                </label>
              ))
            )}
          </div>
        </div>
      </form>
    </Drawer>
  );
}

export function ExamsView({ data, session, lookups, api, activeTab, onChangeTab, onRefresh, confirmAction, showToast }) {
  const { questions, mockExams, subjects } = data;
  const tab = activeTab || "questions";

  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [diffFilter, setDiffFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [qDrawer, setQDrawer] = useState(null);
  const [meDrawer, setMeDrawer] = useState(null);

  const qText = search.trim().toLowerCase();
  const filteredQuestions = questions.filter((item) => {
    if (subjectFilter && String(item.subjectId) !== subjectFilter) return false;
    if (diffFilter && item.difficulty !== diffFilter) return false;
    if (typeFilter && item.type !== typeFilter) return false;
    if (qText && !`${stripHtml(item.contentHtml)} ${item.sectionTag || ""}`.toLowerCase().includes(qText)) return false;
    return true;
  });

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Ngân hàng câu hỏi &amp; Đề thi</h1>
          <p className="page-desc">Soạn câu hỏi trắc nghiệm trực quan (không cần gõ JSON tay) và lắp ghép thành đề ôn tập / thi thử.</p>
        </div>
        <div className="page-actions">
          {tab === "questions" ? (
            <button type="button" className="btn btn-primary" onClick={() => setQDrawer({ mode: "create" })}>
              <Icon name="plus" size="sm" /> Soạn câu hỏi
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => setMeDrawer({ mode: "create" })}>
              <Icon name="plus" size="sm" /> Tạo đề thi mẫu
            </button>
          )}
        </div>
      </div>

      <div className="tab-bar" role="tablist">
        <button type="button" className="tab-btn" role="tab" aria-selected={tab === "questions"} onClick={() => onChangeTab("questions")}>
          Ngân hàng câu hỏi <span className="tab-count">{questions.length}</span>
        </button>
        <button type="button" className="tab-btn" role="tab" aria-selected={tab === "mock-exams"} onClick={() => onChangeTab("mock-exams")}>
          Đề thi mẫu <span className="tab-count">{mockExams.length}</span>
        </button>
      </div>

      {tab === "questions" ? (
        <section className="panel">
          <div className="table-toolbar">
            <div className="toolbar-filters">
              <div className="search-box">
                <Icon name="search" size="sm" />
                <input
                  type="search"
                  className="input search-input"
                  data-search-input
                  placeholder="Tìm nội dung câu hỏi hoặc chuyên đề (phím /)"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <select className="select filter-select" value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} aria-label="Lọc môn học">
                <option value="">Tất cả môn học</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.code}</option>)}
              </select>
              <select className="select filter-select" value={diffFilter} onChange={(e) => setDiffFilter(e.target.value)} aria-label="Lọc độ khó">
                <option value="">Mọi độ khó</option>
                <option value="EASY">Dễ</option>
                <option value="MEDIUM">Trung bình</option>
                <option value="HARD">Khó</option>
                <option value="VERY_HARD">Rất khó</option>
              </select>
              <select className="select filter-select" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} aria-label="Lọc loại câu hỏi">
                <option value="">Mọi loại câu</option>
                <option value="SINGLE_CHOICE">Một đáp án</option>
                <option value="MULTIPLE_CHOICE">Nhiều đáp án</option>
                <option value="FILL_BLANK">Điền khuyết</option>
              </select>
            </div>
          </div>

          {filteredQuestions.length === 0 ? (
            <EmptyState title="Không tìm thấy câu hỏi nào" description="Thử nới lỏng bộ lọc hoặc soạn câu hỏi mới vào ngân hàng." />
          ) : (
            <>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Nội dung câu hỏi</th>
                      <th>Môn</th>
                      <th>Chuyên đề</th>
                      <th>Loại</th>
                      <th>Độ khó</th>
                      <th className="col-actions">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredQuestions.map((q) => (
                      <tr key={q.id}>
                        <td>
                          <div className="cell-primary cell-clamp">{stripHtml(q.contentHtml)}</div>
                          <div className="cell-secondary mono">{String(q.id).slice(0, 8)}…</div>
                        </td>
                        <td><CodePill code={lookups.subjectCode(q.subjectId)} /></td>
                        <td>{q.sectionTag || "—"}</td>
                        <td><StatusBadge value={q.type} /></td>
                        <td><StatusBadge value={q.difficulty} /></td>
                        <td className="col-actions">
                          <div className="row-actions">
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setQDrawer({ mode: "edit", item: q })}>Sửa</button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-icon btn-sm"
                              aria-label="Xóa câu hỏi"
                              onClick={() =>
                                confirmAction({
                                  title: "Xóa câu hỏi khỏi ngân hàng?",
                                  message: "Các bản ghi câu trả lời hoặc đánh dấu tham chiếu tới câu hỏi này cũng có thể bị ảnh hưởng.",
                                  confirmLabel: "Xóa câu hỏi",
                                  onConfirm: async () => {
                                    await api.apiCall("exam", `/api/questions/${q.id}`, { method: "DELETE" });
                                    showToast("Đã xóa câu hỏi.", "success");
                                    await onRefresh();
                                  },
                                })
                              }
                            >
                              <Icon name="trash" size="sm" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="table-footer">
                <span>Hiển thị {filteredQuestions.length} / {questions.length} câu hỏi</span>
                <span>Nguồn: /api/questions</span>
              </div>
            </>
          )}
        </section>
      ) : null}

      {tab === "mock-exams" ? (
        <section className="panel">
          {mockExams.length === 0 ? (
            <EmptyState title="Chưa có đề thi mẫu nào" description="Tạo đề mẫu bằng cách chọn câu hỏi từ ngân hàng câu hỏi." />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Tên đề thi mẫu</th>
                    <th>Môn</th>
                    <th>Loại đề</th>
                    <th className="col-num">Thời lượng</th>
                    <th className="col-num">Số câu</th>
                    <th className="col-num">Điểm đạt</th>
                    <th>Phạm vi</th>
                    <th className="col-actions">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {mockExams.map((m) => (
                    <tr key={m.id}>
                      <td>
                        <div className="cell-primary">{m.title}</div>
                        <div className="cell-secondary mono">{String(m.id).slice(0, 8)}…</div>
                      </td>
                      <td><CodePill code={lookups.subjectCode(m.subjectId)} /></td>
                      <td><StatusBadge value={m.examType} /></td>
                      <td className="col-num">{m.durationMinutes} phút</td>
                      <td className="col-num">{m.totalQuestions}</td>
                      <td className="col-num mono">{Number(m.passScore ?? 5).toFixed(2)}</td>
                      <td>{m.isPublic ? <StatusBadge value="APPROVED" label="Công khai" /> : <StatusBadge value="CLOSED" label="Nội bộ lớp" />}</td>
                      <td className="col-actions">
                        <div className="row-actions">
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setMeDrawer({ mode: "edit", item: m })}>Sửa</button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon btn-sm"
                            aria-label="Xóa đề thi mẫu"
                            onClick={() =>
                              confirmAction({
                                title: "Xóa đề thi mẫu?",
                                message: "Xóa đề mẫu sẽ xóa các lịch thi, lượt thi và bảng xếp hạng gắn với đề này.",
                                confirmLabel: "Xóa đề mẫu",
                                onConfirm: async () => {
                                  await api.apiCall("exam", `/api/mock-exams/${m.id}`, { method: "DELETE" });
                                  showToast("Đã xóa đề thi mẫu.", "success");
                                  await onRefresh();
                                },
                              })
                            }
                          >
                            <Icon name="trash" size="sm" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}

      {qDrawer ? (
        <QuestionFormDrawer
          key={qDrawer.item?.id || "new-q"}
          open
          existing={qDrawer.item || null}
          subjects={subjects}
          userId={session.user?.id}
          api={api}
          onClose={() => setQDrawer(null)}
          onSaved={onRefresh}
          showToast={showToast}
        />
      ) : null}

      {meDrawer ? (
        <MockExamFormDrawer
          key={meDrawer.item?.id || "new-me"}
          open
          existing={meDrawer.item || null}
          subjects={subjects}
          questions={questions}
          userId={session.user?.id}
          api={api}
          onClose={() => setMeDrawer(null)}
          onSaved={onRefresh}
          showToast={showToast}
        />
      ) : null}
    </>
  );
}
