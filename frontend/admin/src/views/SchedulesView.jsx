// Phân hệ 6: Lịch thi & Giám sát lượt thi (exam-service:8083)

import { useState } from "react";
import { Icon } from "../components/Icons.jsx";
import { Drawer, EmptyState, StatusBadge } from "../components/Primitives.jsx";
import { formatDateTime, formatDuration, stripHtml, toInputDateTime } from "../lib/formatters.js";

function ExamScheduleFormDrawer({ open, existing, mockExams, classrooms, subjects, api, onClose, onSaved, showToast }) {
  const isEdit = Boolean(existing);
  const [title, setTitle] = useState(existing?.title || "");
  const [mockExamId, setMockExamId] = useState(existing?.mockExamId || mockExams[0]?.id || "");
  const [subjectId, setSubjectId] = useState(String(existing?.subjectId || subjects[0]?.id || ""));
  const [classroomId, setClassroomId] = useState(existing?.classroomId ? String(existing.classroomId) : "");
  const [startAt, setStartAt] = useState(toInputDateTime(existing?.startAt || "2026-12-27T08:00"));
  const [endAt, setEndAt] = useState(toInputDateTime(existing?.endAt || "2026-12-27T10:00"));
  const [lateEntryMinutes, setLateEntryMinutes] = useState(String(existing?.lateEntryMinutes ?? 15));
  const [maxAttempts, setMaxAttempts] = useState(String(existing?.maxAttempts ?? 1));
  const [status, setStatus] = useState(existing?.status || "SCHEDULED");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      title: title.trim(),
      mockExamId,
      subjectId: Number(subjectId),
      classroomId: classroomId ? Number(classroomId) : null,
      startAt: `${startAt}:00`,
      endAt: `${endAt}:00`,
      lateEntryMinutes: Number(lateEntryMinutes || 0),
      maxAttempts: Number(maxAttempts || 1),
      status,
    };
    try {
      if (isEdit) await api.apiCall("exam", `/api/exam-schedules/${existing.id}`, { method: "PUT", body: payload });
      else await api.apiCall("exam", "/api/exam-schedules", { method: "POST", body: payload });
      showToast("Đã lưu lịch thi.", "success");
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
      title={isEdit ? "Cập nhật lịch thi" : "Tạo lịch thi mới"}
      subtitle="Thời gian mở thi (startAt) phải sớm hơn thời gian đóng (endAt)"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Hủy</button>
          <button type="submit" form="es-form" className="btn btn-primary" disabled={saving}>
            {saving ? "Đang lưu..." : isEdit ? "Lưu lịch thi" : "Tạo lịch thi"}
          </button>
        </>
      }
    >
      <form id="es-form" className="form-stack" onSubmit={handleSubmit}>
        <div className="field">
          <label className="field-label">Tên kỳ thi <span className="req">*</span></label>
          <input className="input" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Thi cuối kỳ LTW3 - Nhóm 01" />
        </div>
        <div className="field">
          <label className="field-label">Đề thi mẫu <span className="req">*</span></label>
          <select className="select" required value={mockExamId} onChange={(e) => setMockExamId(e.target.value)}>
            {mockExams.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
          </select>
        </div>
        <div className="form-grid-2">
          <div className="field">
            <label className="field-label">Môn học <span className="req">*</span></label>
            <select className="select" required value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.code}</option>)}
            </select>
          </div>
          <div className="field">
            <label className="field-label">Phạm vi lớp học</label>
            <select className="select" value={classroomId} onChange={(e) => setClassroomId(e.target.value)}>
              <option value="">Công khai toàn trường</option>
              {classrooms.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>
        <div className="form-grid-2">
          <div className="field">
            <label className="field-label">Mở thi lúc <span className="req">*</span></label>
            <input className="input" type="datetime-local" required value={startAt} onChange={(e) => setStartAt(e.target.value)} />
          </div>
          <div className="field">
            <label className="field-label">Đóng thi lúc <span className="req">*</span></label>
            <input className="input" type="datetime-local" required value={endAt} onChange={(e) => setEndAt(e.target.value)} />
          </div>
        </div>
        <div className="form-grid-2">
          <div className="field">
            <label className="field-label">Cho phép vào trễ (phút)</label>
            <input className="input tabular" type="number" min="0" value={lateEntryMinutes} onChange={(e) => setLateEntryMinutes(e.target.value)} />
          </div>
          <div className="field">
            <label className="field-label">Số lượt thi tối đa</label>
            <input className="input tabular" type="number" min="1" value={maxAttempts} onChange={(e) => setMaxAttempts(e.target.value)} />
          </div>
        </div>
        <div className="field">
          <label className="field-label">Trạng thái</label>
          <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
            {["SCHEDULED", "ONGOING", "CLOSED"].map((st) => <option key={st} value={st}>{st}</option>)}
          </select>
        </div>
      </form>
    </Drawer>
  );
}

export function SchedulesView({ data, lookups, api, activeTab, onChangeTab, onRefresh, confirmAction, showToast }) {
  const { examSchedules, examAttempts, mockExams, classrooms, subjects } = data;
  const tab = activeTab || "exam-schedules";
  const [attemptStatus, setAttemptStatus] = useState("");
  const [scheduleDrawer, setScheduleDrawer] = useState(null);
  const [resultState, setResultState] = useState({ open: false, loading: false, attemptId: null, data: null });

  const filteredAttempts = examAttempts.filter((a) => !attemptStatus || a.status === attemptStatus);

  const openAttemptResult = async (attemptId) => {
    setResultState({ open: true, loading: true, attemptId, data: null });
    try {
      const res = await api.apiCall("exam", `/api/exam-attempts/${attemptId}/result`);
      setResultState({ open: true, loading: false, attemptId, data: res });
    } catch (err) {
      setResultState({ open: false, loading: false, attemptId: null, data: null });
      showToast(err.message, "error");
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Lịch thi &amp; Giám sát lượt thi</h1>
          <p className="page-desc">Lên lịch ca thi theo lớp hoặc công khai toàn trường và kiểm tra chi tiết từng bài làm đã chấm điểm.</p>
        </div>
        <div className="page-actions">
          {tab === "exam-schedules" ? (
            <button type="button" className="btn btn-primary" onClick={() => setScheduleDrawer({ mode: "create" })}>
              <Icon name="plus" size="sm" /> Tạo lịch thi
            </button>
          ) : null}
        </div>
      </div>

      <div className="tab-bar" role="tablist">
        <button type="button" className="tab-btn" role="tab" aria-selected={tab === "exam-schedules"} onClick={() => onChangeTab("exam-schedules")}>
          Lịch thi <span className="tab-count">{examSchedules.length}</span>
        </button>
        <button type="button" className="tab-btn" role="tab" aria-selected={tab === "attempts"} onClick={() => onChangeTab("attempts")}>
          Lượt thi &amp; Kết quả <span className="tab-count">{examAttempts.length}</span>
        </button>
      </div>

      {tab === "exam-schedules" ? (
        <section className="panel">
          {examSchedules.length === 0 ? (
            <EmptyState title="Chưa có lịch thi nào" description="Tạo lịch thi mới để gán khung giờ mở đề cho lớp học." />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Tên kỳ thi</th>
                    <th>Đề thi mẫu</th>
                    <th>Phạm vi</th>
                    <th>Khung giờ mở – đóng</th>
                    <th className="col-num">Vào trễ / Lượt</th>
                    <th>Trạng thái</th>
                    <th className="col-actions">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {examSchedules.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <div className="cell-primary">{s.title}</div>
                        <div className="cell-secondary">{lookups.subjectCode(s.subjectId)}</div>
                      </td>
                      <td>{lookups.mockExamTitle(s.mockExamId)}</td>
                      <td>{lookups.classroomName(s.classroomId)}</td>
                      <td className="tabular">
                        {formatDateTime(s.startAt)}
                        <div className="cell-secondary">→ {formatDateTime(s.endAt)}</div>
                      </td>
                      <td className="col-num">{s.lateEntryMinutes ?? 15}p · {s.maxAttempts ?? 1} lượt</td>
                      <td><StatusBadge value={s.status} /></td>
                      <td className="col-actions">
                        <div className="row-actions">
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setScheduleDrawer({ mode: "edit", item: s })}>Sửa</button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon btn-sm"
                            aria-label="Xóa lịch thi"
                            onClick={() =>
                              confirmAction({
                                title: "Xóa lịch thi này?",
                                message: "Lịch thi sẽ bị gỡ bỏ. Các lượt thi đã nộp vẫn được giữ lại (scheduleId = null).",
                                confirmLabel: "Xóa lịch thi",
                                onConfirm: async () => {
                                  await api.apiCall("exam", `/api/exam-schedules/${s.id}`, { method: "DELETE" });
                                  showToast("Đã xóa lịch thi.", "success");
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

      {tab === "attempts" ? (
        <section className="panel">
          <div className="table-toolbar">
            <div className="toolbar-filters">
              <select className="select filter-select" value={attemptStatus} onChange={(e) => setAttemptStatus(e.target.value)} aria-label="Lọc trạng thái lượt thi">
                <option value="">Mọi trạng thái</option>
                <option value="IN_PROGRESS">Đang làm bài</option>
                <option value="SUBMITTED">Đã nộp</option>
                <option value="EXPIRED">Hết giờ</option>
              </select>
            </div>
          </div>

          {filteredAttempts.length === 0 ? (
            <EmptyState title="Không có lượt thi nào" description="Chưa có thí sinh nào ở trạng thái đã chọn." />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="col-num" style={{ width: 52 }}>ID</th>
                    <th style={{ minWidth: 135 }}>Sinh viên</th>
                    <th style={{ minWidth: 190 }}>Đề thi</th>
                    <th>Chế độ</th>
                    <th>Trạng thái</th>
                    <th className="col-num">Điểm (Đúng)</th>
                    <th className="col-num">Thời lượng</th>
                    <th className="col-actions">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAttempts.map((a) => (
                    <tr key={a.id}>
                      <td className="col-num mono">{a.id}</td>
                      <td className="cell-primary">{lookups.userShort(a.studentId)}</td>
                      <td>{lookups.mockExamTitle(a.mockExamId)}</td>
                      <td><StatusBadge value={a.mode} /></td>
                      <td><StatusBadge value={a.status} /></td>
                      <td className="col-num mono">
                        <strong>{Number(a.score ?? 0).toFixed(2)}</strong>{" "}
                        <span className="cell-secondary">({a.totalCorrect ?? 0}/{a.totalQuestions ?? 0})</span>
                      </td>
                      <td className="col-num">{formatDuration(a.durationSeconds)}</td>
                      <td className="col-actions">
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={a.status === "IN_PROGRESS"}
                            onClick={() => openAttemptResult(a.id)}
                          >
                            Chi tiết
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon btn-sm"
                            aria-label="Xóa lượt thi"
                            onClick={() =>
                              confirmAction({
                                title: `Xóa lượt thi #${a.id}?`,
                                message: "Thao tác này sẽ xóa lượt thi cùng các câu trả lời đã lưu của thí sinh.",
                                confirmLabel: "Xóa lượt thi",
                                onConfirm: async () => {
                                  await api.apiCall("exam", `/api/exam-attempts/${a.id}`, { method: "DELETE" });
                                  showToast("Đã xóa lượt thi.", "success");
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

      <Drawer
        open={resultState.open}
        title={
          resultState.data
            ? `Bài làm #${resultState.attemptId} — ${lookups.userShort(resultState.data.attempt?.studentId)}`
            : `Chi tiết bài làm #${resultState.attemptId || ""}`
        }
        subtitle={resultState.data ? resultState.data.mockExamTitle || lookups.mockExamTitle(resultState.data.attempt?.mockExamId) : ""}
        onClose={() => setResultState({ open: false, loading: false, attemptId: null, data: null })}
        footer={<button type="button" className="btn btn-secondary" onClick={() => setResultState({ open: false, loading: false, attemptId: null, data: null })}>Đóng</button>}
      >
        {resultState.loading || !resultState.data ? (
          <div className="form-stack">
            <div className="skeleton-line" style={{ width: "70%" }} />
            <div className="skeleton-line" style={{ width: "90%" }} />
          </div>
        ) : (
          <>
            <div className="kv-list">
              <div>
                <div className="kv-item-label">Điểm số</div>
                <div className="kv-item-value mono">{Number(resultState.data.attempt?.score ?? 0).toFixed(2)} / 10.00</div>
              </div>
              <div>
                <div className="kv-item-label">Kết quả đánh giá</div>
                <div className="kv-item-value">
                  {resultState.data.passed ? <StatusBadge value="APPROVED" label="Đạt yêu cầu" /> : <StatusBadge value="EXPIRED" label="Chưa đạt" />}
                </div>
              </div>
              <div>
                <div className="kv-item-label">Số câu đúng</div>
                <div className="kv-item-value tabular">
                  {resultState.data.attempt?.totalCorrect ?? 0} / {resultState.data.attempt?.totalQuestions ?? 0}
                </div>
              </div>
              <div>
                <div className="kv-item-label">Thời gian làm bài</div>
                <div className="kv-item-value tabular">{formatDuration(resultState.data.attempt?.durationSeconds)}</div>
              </div>
            </div>

            <div className="drawer-section-title">Chi tiết từng câu trả lời ({(resultState.data.answers || []).length})</div>
            {(resultState.data.answers || []).length === 0 ? (
              <p className="cell-secondary">Chưa có bản ghi câu trả lời chi tiết.</p>
            ) : (
              resultState.data.answers.map((ans, idx) => (
                <div className="answer-item" key={ans.questionId || idx}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                    <strong className="tabular">Câu {idx + 1} · {ans.sectionTag || "Chung"}</strong>
                    {ans.isCorrect ? <StatusBadge value="APPROVED" label="Đúng" /> : <StatusBadge value="EXPIRED" label="Sai" />}
                  </div>
                  <div>{stripHtml(ans.contentHtml)}</div>
                  <div className="cell-secondary mono">Đáp án đã chọn: {ans.selectedOption || "(Bỏ trống)"}</div>
                  {ans.explanationHtml ? <div className="cell-secondary">Giải thích: {stripHtml(ans.explanationHtml)}</div> : null}
                </div>
              ))
            )}
          </>
        )}
      </Drawer>

      {scheduleDrawer ? (
        <ExamScheduleFormDrawer
          key={scheduleDrawer.item?.id || "new-es"}
          open
          existing={scheduleDrawer.item || null}
          mockExams={mockExams}
          classrooms={classrooms}
          subjects={subjects}
          api={api}
          onClose={() => setScheduleDrawer(null)}
          onSaved={onRefresh}
          showToast={showToast}
        />
      ) : null}
    </>
  );
}
