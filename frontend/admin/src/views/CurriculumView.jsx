// Phân hệ 4: Chương trình học (Chương & Bài học), Lịch học và Bài tập lớp

import { useState } from "react";
import { Icon } from "../components/Icons.jsx";
import { Drawer, EmptyState, StatusBadge } from "../components/Primitives.jsx";
import { formatDateOnly, formatDateTime, toInputDateTime } from "../lib/formatters.js";

function SectionFormDrawer({ open, existing, classrooms, defaultClassId, api, onClose, onSaved, showToast }) {
  const isEdit = Boolean(existing);
  const [classroomId, setClassroomId] = useState(String(existing?.classroomId || defaultClassId || classrooms[0]?.id || ""));
  const [title, setTitle] = useState(existing?.title || "");
  const [orderIndex, setOrderIndex] = useState(String(existing?.orderIndex ?? 1));
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = { classroomId: Number(classroomId), title: title.trim(), orderIndex: Number(orderIndex || 0) };
    try {
      if (isEdit) await api.apiCall("learning", `/api/sections/${existing.id}`, { method: "PUT", body: payload });
      else await api.apiCall("learning", "/api/sections", { method: "POST", body: payload });
      showToast("Đã lưu chương học.", "success");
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
      title={isEdit ? "Chỉnh sửa chương học" : "Thêm chương học mới"}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Hủy</button>
          <button type="submit" form="sec-form" className="btn btn-primary" disabled={saving}>
            {saving ? "Đang lưu..." : isEdit ? "Lưu chương" : "Tạo chương"}
          </button>
        </>
      }
    >
      <form id="sec-form" className="form-stack" onSubmit={handleSubmit}>
        <div className="field">
          <label className="field-label">Lớp học <span className="req">*</span></label>
          <select className="select" required value={classroomId} onChange={(e) => setClassroomId(e.target.value)}>
            {classrooms.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label className="field-label">Tiêu đề chương <span className="req">*</span></label>
          <input className="input" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Chương 3: Kiểm thử & Triển khai" />
        </div>
        <div className="field">
          <label className="field-label">Thứ tự hiển thị</label>
          <input className="input tabular" type="number" min="0" value={orderIndex} onChange={(e) => setOrderIndex(e.target.value)} />
        </div>
      </form>
    </Drawer>
  );
}

function LessonFormDrawer({ open, existing, sectionId, api, onClose, onSaved, showToast }) {
  const isEdit = Boolean(existing);
  const [title, setTitle] = useState(existing?.title || "");
  const [orderIndex, setOrderIndex] = useState(String(existing?.orderIndex ?? 1));
  const [videoUrl, setVideoUrl] = useState(existing?.videoUrl || "");
  const [attachmentPdfUrl, setAttachmentPdfUrl] = useState(existing?.attachmentPdfUrl || "");
  const [contentHtml, setContentHtml] = useState(existing?.contentHtml || "");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      sectionId,
      title: title.trim(),
      orderIndex: Number(orderIndex || 0),
      videoUrl: videoUrl.trim() || null,
      attachmentPdfUrl: attachmentPdfUrl.trim() || null,
      contentHtml: contentHtml.trim(),
    };
    try {
      if (isEdit) await api.apiCall("learning", `/api/lessons/${existing.id}`, { method: "PUT", body: payload });
      else await api.apiCall("learning", "/api/lessons", { method: "POST", body: payload });
      showToast("Đã lưu bài học.", "success");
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
      title={isEdit ? "Chỉnh sửa bài học" : "Thêm bài học mới"}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Hủy</button>
          <button type="submit" form="lesson-form" className="btn btn-primary" disabled={saving}>
            {saving ? "Đang lưu..." : isEdit ? "Lưu bài học" : "Thêm bài học"}
          </button>
        </>
      }
    >
      <form id="lesson-form" className="form-stack" onSubmit={handleSubmit}>
        <div className="field">
          <label className="field-label">Tiêu đề bài học <span className="req">*</span></label>
          <input className="input" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Bài 4: Tối ưu hóa truy vấn JPA" />
        </div>
        <div className="form-grid-2">
          <div className="field">
            <label className="field-label">Thứ tự bài</label>
            <input className="input tabular" type="number" min="0" value={orderIndex} onChange={(e) => setOrderIndex(e.target.value)} />
          </div>
          <div className="field">
            <label className="field-label">Link Video bài giảng</label>
            <input className="input" type="url" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="https://..." />
          </div>
        </div>
        <div className="field">
          <label className="field-label">Link tài liệu PDF</label>
          <input className="input" type="url" value={attachmentPdfUrl} onChange={(e) => setAttachmentPdfUrl(e.target.value)} placeholder="https://..." />
        </div>
        <div className="field">
          <label className="field-label">Nội dung bài học</label>
          <textarea className="textarea" value={contentHtml} onChange={(e) => setContentHtml(e.target.value)} />
        </div>
      </form>
    </Drawer>
  );
}

function ClassScheduleFormDrawer({ open, existing, classrooms, api, onClose, onSaved, showToast }) {
  const isEdit = Boolean(existing);
  const [classroomId, setClassroomId] = useState(String(existing?.classroomId || classrooms[0]?.id || ""));
  const [title, setTitle] = useState(existing?.title || "");
  const [scheduleDate, setScheduleDate] = useState(existing?.scheduleDate || "2026-12-27");
  const [status, setStatus] = useState(existing?.status || "UPCOMING");
  const [startTime, setStartTime] = useState(String(existing?.startTime || "08:00").slice(0, 5));
  const [endTime, setEndTime] = useState(String(existing?.endTime || "10:00").slice(0, 5));
  const [meetingUrl, setMeetingUrl] = useState(existing?.meetingUrl || "");
  const [note, setNote] = useState(existing?.note || "");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      classroomId: Number(classroomId),
      title: title.trim(),
      scheduleDate,
      startTime: `${startTime}:00`,
      endTime: `${endTime}:00`,
      status,
      meetingUrl: meetingUrl.trim() || null,
      note: note.trim() || null,
    };
    try {
      if (isEdit) await api.apiCall("learning", `/api/class-schedules/${existing.id}`, { method: "PUT", body: payload });
      else await api.apiCall("learning", "/api/class-schedules", { method: "POST", body: payload });
      showToast("Đã lưu lịch học.", "success");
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
      title={isEdit ? "Cập nhật lịch học" : "Tạo lịch buổi học mới"}
      subtitle="Giờ bắt đầu phải đứng trước giờ kết thúc"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Hủy</button>
          <button type="submit" form="cs-form" className="btn btn-primary" disabled={saving}>
            {saving ? "Đang lưu..." : isEdit ? "Lưu thay đổi" : "Tạo lịch học"}
          </button>
        </>
      }
    >
      <form id="cs-form" className="form-stack" onSubmit={handleSubmit}>
        <div className="field">
          <label className="field-label">Lớp học <span className="req">*</span></label>
          <select className="select" required value={classroomId} onChange={(e) => setClassroomId(e.target.value)}>
            {classrooms.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label className="field-label">Tiêu đề buổi học <span className="req">*</span></label>
          <input className="input" required value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="form-grid-2">
          <div className="field">
            <label className="field-label">Ngày học <span className="req">*</span></label>
            <input className="input" type="date" required value={scheduleDate} onChange={(e) => setScheduleDate(e.target.value)} />
          </div>
          <div className="field">
            <label className="field-label">Trạng thái</label>
            <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
              {["UPCOMING", "LIVE", "COMPLETED", "CANCELLED"].map((st) => <option key={st} value={st}>{st}</option>)}
            </select>
          </div>
        </div>
        <div className="form-grid-2">
          <div className="field">
            <label className="field-label">Giờ bắt đầu <span className="req">*</span></label>
            <input className="input" type="time" required value={startTime} onChange={(e) => setStartTime(e.target.value)} />
          </div>
          <div className="field">
            <label className="field-label">Giờ kết thúc <span className="req">*</span></label>
            <input className="input" type="time" required value={endTime} onChange={(e) => setEndTime(e.target.value)} />
          </div>
        </div>
        <div className="field">
          <label className="field-label">Link phòng học trực tuyến</label>
          <input className="input" type="url" value={meetingUrl} onChange={(e) => setMeetingUrl(e.target.value)} placeholder="https://meet.example.com/..." />
        </div>
        <div className="field">
          <label className="field-label">Ghi chú</label>
          <textarea className="textarea" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
      </form>
    </Drawer>
  );
}

function AssignmentFormDrawer({ open, existing, classrooms, mockExams, api, onClose, onSaved, showToast }) {
  const isEdit = Boolean(existing);
  const [title, setTitle] = useState(existing?.title || "");
  const [classroomId, setClassroomId] = useState(String(existing?.classroomId || classrooms[0]?.id || ""));
  const [mockExamId, setMockExamId] = useState(existing?.mockExamId || mockExams[0]?.id || "");
  const [maxAttempts, setMaxAttempts] = useState(String(existing?.maxAttempts ?? 3));
  const [startTime, setStartTime] = useState(toInputDateTime(existing?.startTime));
  const [deadline, setDeadline] = useState(toInputDateTime(existing?.deadline));
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      classroomId: Number(classroomId),
      mockExamId,
      title: title.trim(),
      maxAttempts: Number(maxAttempts),
      startTime: startTime ? `${startTime}:00` : null,
      deadline: deadline ? `${deadline}:00` : null,
    };
    try {
      if (isEdit) await api.apiCall("learning", `/api/classroom-assignments/${existing.id}`, { method: "PUT", body: payload });
      else await api.apiCall("learning", "/api/classroom-assignments", { method: "POST", body: payload });
      showToast("Đã lưu bài tập lớp.", "success");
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
      title={isEdit ? "Cập nhật bài tập" : "Giao bài tập mới cho lớp"}
      subtitle="Gắn đề thi mẫu từ exam-service với hạn nộp và số lượt làm tối đa"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Hủy</button>
          <button type="submit" form="asg-form" className="btn btn-primary" disabled={saving}>
            {saving ? "Đang lưu..." : isEdit ? "Lưu thay đổi" : "Giao bài tập"}
          </button>
        </>
      }
    >
      <form id="asg-form" className="form-stack" onSubmit={handleSubmit}>
        <div className="field">
          <label className="field-label">Tiêu đề bài tập <span className="req">*</span></label>
          <input className="input" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Bài tập ôn tập Chương 2" />
        </div>
        <div className="form-grid-2">
          <div className="field">
            <label className="field-label">Lớp học <span className="req">*</span></label>
            <select className="select" required value={classroomId} onChange={(e) => setClassroomId(e.target.value)}>
              {classrooms.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label className="field-label">Số lượt làm tối đa <span className="req">*</span></label>
            <input className="input tabular" type="number" min="1" required value={maxAttempts} onChange={(e) => setMaxAttempts(e.target.value)} />
          </div>
        </div>
        <div className="field">
          <label className="field-label">Đề thi mẫu <span className="req">*</span></label>
          <select className="select" required value={mockExamId} onChange={(e) => setMockExamId(e.target.value)}>
            {mockExams.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
          </select>
        </div>
        <div className="form-grid-2">
          <div className="field">
            <label className="field-label">Thời gian mở</label>
            <input className="input" type="datetime-local" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
          </div>
          <div className="field">
            <label className="field-label">Hạn nộp</label>
            <input className="input" type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          </div>
        </div>
      </form>
    </Drawer>
  );
}

export function CurriculumView({ data, lookups, api, activeTab, onChangeTab, onRefresh, confirmAction, showToast }) {
  const { classrooms, sections, lessons, classSchedules, classroomAssignments, mockExams } = data;
  const tab = activeTab || "tree";
  const [selectedClass, setSelectedClass] = useState(() => (classrooms[0] ? String(classrooms[0].id) : ""));
  const [scheduleStatus, setScheduleStatus] = useState("");

  const [sectionDrawer, setSectionDrawer] = useState(null);
  const [lessonDrawer, setLessonDrawer] = useState(null);
  const [scheduleDrawer, setScheduleDrawer] = useState(null);
  const [assignmentDrawer, setAssignmentDrawer] = useState(null);

  const visibleSections = sections
    .filter((s) => !selectedClass || String(s.classroomId) === selectedClass)
    .sort((a, b) => (a.orderIndex || 0) - (b.orderIndex || 0));

  const visibleSchedules = classSchedules.filter((s) => !scheduleStatus || s.status === scheduleStatus);

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Chương trình &amp; Lịch học</h1>
          <p className="page-desc">Biên soạn cây Chương → Bài học, xếp lịch giảng dạy trực tuyến và giao bài tập cho từng lớp.</p>
        </div>
        <div className="page-actions">
          {tab === "tree" ? (
            <button type="button" className="btn btn-primary" onClick={() => setSectionDrawer({ mode: "create" })}>
              <Icon name="plus" size="sm" /> Thêm chương học
            </button>
          ) : tab === "schedules" ? (
            <button type="button" className="btn btn-primary" onClick={() => setScheduleDrawer({ mode: "create" })}>
              <Icon name="plus" size="sm" /> Tạo buổi học
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => setAssignmentDrawer({ mode: "create" })}>
              <Icon name="plus" size="sm" /> Giao bài tập mới
            </button>
          )}
        </div>
      </div>

      <div className="tab-bar" role="tablist">
        <button type="button" className="tab-btn" role="tab" aria-selected={tab === "tree"} onClick={() => onChangeTab("tree")}>
          Chương &amp; Bài học <span className="tab-count">{sections.length} · {lessons.length}</span>
        </button>
        <button type="button" className="tab-btn" role="tab" aria-selected={tab === "schedules"} onClick={() => onChangeTab("schedules")}>
          Lịch học <span className="tab-count">{classSchedules.length}</span>
        </button>
        <button type="button" className="tab-btn" role="tab" aria-selected={tab === "assignments"} onClick={() => onChangeTab("assignments")}>
          Bài tập lớp <span className="tab-count">{classroomAssignments.length}</span>
        </button>
      </div>

      {tab === "tree" ? (
        <section className="panel">
          <div className="table-toolbar">
            <div className="toolbar-filters">
              <select className="select filter-select" value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)} aria-label="Chọn lớp học">
                <option value="">Tất cả lớp học</option>
                {classrooms.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>

          {visibleSections.length === 0 ? (
            <EmptyState
              title="Lớp học chưa có chương nào"
              description="Tạo chương học đầu tiên rồi thêm các bài giảng video hoặc tài liệu PDF vào bên trong."
            />
          ) : (
            <div className="tree-list">
              {visibleSections.map((sec) => {
                const secLessons = lessons
                  .filter((l) => l.sectionId === sec.id)
                  .sort((a, b) => (a.orderIndex || 0) - (b.orderIndex || 0));
                return (
                  <div className="tree-section" key={sec.id}>
                    <div className="tree-section-head">
                      <div>
                        <div className="cell-primary">{sec.title}</div>
                        <div className="cell-secondary tabular">
                          {lookups.classroomName(sec.classroomId)} · Thứ tự #{sec.orderIndex ?? 0} · {secLessons.length} bài học
                        </div>
                      </div>
                      <div className="row-actions">
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setLessonDrawer({ sectionId: sec.id, item: null })}>
                          <Icon name="plus" size="sm" /> Thêm bài học
                        </button>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSectionDrawer({ mode: "edit", item: sec })}>Sửa</button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon btn-sm"
                          aria-label="Xóa chương học"
                          onClick={() =>
                            confirmAction({
                              title: "Xóa chương học này?",
                              message: "Toàn bộ bài học nằm trong chương này cũng sẽ bị xóa theo khóa ngoại.",
                              confirmLabel: "Xóa chương học",
                              onConfirm: async () => {
                                await api.apiCall("learning", `/api/sections/${sec.id}`, { method: "DELETE" });
                                showToast("Đã xóa chương học.", "success");
                                await onRefresh();
                              },
                            })
                          }
                        >
                          <Icon name="trash" size="sm" />
                        </button>
                      </div>
                    </div>

                    <ul className="tree-lessons">
                      {secLessons.length === 0 ? (
                        <li className="tree-lesson-row">
                          <span className="cell-secondary">Chưa có bài học trong chương này.</span>
                        </li>
                      ) : (
                        secLessons.map((l) => (
                          <li className="tree-lesson-row" key={l.id}>
                            <div>
                              <div className="cell-primary">{l.title}</div>
                              <div className="cell-secondary">
                                {l.videoUrl ? "Có video bài giảng" : "Không video"} · {l.attachmentPdfUrl ? "Có tài liệu PDF" : "Không PDF"}
                              </div>
                            </div>
                            <div className="row-actions">
                              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setLessonDrawer({ sectionId: sec.id, item: l })}>Sửa</button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-icon btn-sm"
                                aria-label="Xóa bài học"
                                onClick={() =>
                                  confirmAction({
                                    title: "Xóa bài học này?",
                                    message: "Thao tác xóa bài học sẽ xóa tiến độ học liên quan của sinh viên.",
                                    confirmLabel: "Xóa bài học",
                                    onConfirm: async () => {
                                      await api.apiCall("learning", `/api/lessons/${l.id}`, { method: "DELETE" });
                                      showToast("Đã xóa bài học.", "success");
                                      await onRefresh();
                                    },
                                  })
                                }
                              >
                                <Icon name="trash" size="sm" />
                              </button>
                            </div>
                          </li>
                        ))
                      )}
                    </ul>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : null}

      {tab === "schedules" ? (
        <section className="panel">
          <div className="table-toolbar">
            <div className="toolbar-filters">
              <select className="select filter-select" value={scheduleStatus} onChange={(e) => setScheduleStatus(e.target.value)} aria-label="Lọc trạng thái buổi học">
                <option value="">Mọi trạng thái</option>
                <option value="LIVE">Đang học (LIVE)</option>
                <option value="UPCOMING">Sắp diễn ra (UPCOMING)</option>
                <option value="COMPLETED">Hoàn thành (COMPLETED)</option>
                <option value="CANCELLED">Đã hủy (CANCELLED)</option>
              </select>
            </div>
          </div>

          {visibleSchedules.length === 0 ? (
            <EmptyState title="Không có buổi học nào" description="Tạo lịch học mới để thông báo thời khóa biểu tới sinh viên." />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Buổi học</th>
                    <th>Lớp học</th>
                    <th>Ngày &amp; Khung giờ</th>
                    <th>Trạng thái</th>
                    <th className="col-actions">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleSchedules.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <div className="cell-primary">{s.title}</div>
                        <div className="cell-secondary cell-clamp">{s.note || s.meetingUrl || "—"}</div>
                      </td>
                      <td>{lookups.classroomName(s.classroomId)}</td>
                      <td className="tabular">
                        {formatDateOnly(s.scheduleDate)}
                        <div className="cell-secondary mono">{String(s.startTime || "").slice(0, 5)} – {String(s.endTime || "").slice(0, 5)}</div>
                      </td>
                      <td><StatusBadge value={s.status} /></td>
                      <td className="col-actions">
                        <div className="row-actions">
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setScheduleDrawer({ mode: "edit", item: s })}>Sửa</button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon btn-sm"
                            aria-label="Xóa lịch học"
                            onClick={() =>
                              confirmAction({
                                title: "Xóa lịch buổi học này?",
                                message: "Buổi học sẽ bị xóa khỏi thời khóa biểu của lớp.",
                                confirmLabel: "Xóa lịch học",
                                onConfirm: async () => {
                                  await api.apiCall("learning", `/api/class-schedules/${s.id}`, { method: "DELETE" });
                                  showToast("Đã xóa lịch học.", "success");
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

      {tab === "assignments" ? (
        <section className="panel">
          {classroomAssignments.length === 0 ? (
            <EmptyState title="Chưa có bài tập nào" description="Giao bài tập gắn với đề thi mẫu cho lớp học." />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Tiêu đề bài tập</th>
                    <th>Lớp học</th>
                    <th>Đề thi mẫu</th>
                    <th>Hạn nộp</th>
                    <th className="col-num">Lượt tối đa</th>
                    <th className="col-actions">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {classroomAssignments.map((a) => (
                    <tr key={a.id}>
                      <td className="cell-primary">{a.title}</td>
                      <td>{lookups.classroomName(a.classroomId)}</td>
                      <td>{lookups.mockExamTitle(a.mockExamId)}</td>
                      <td className="tabular">{formatDateTime(a.deadline)}</td>
                      <td className="col-num">{a.maxAttempts}</td>
                      <td className="col-actions">
                        <div className="row-actions">
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAssignmentDrawer({ mode: "edit", item: a })}>Sửa</button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon btn-sm"
                            aria-label="Xóa bài tập"
                            onClick={() =>
                              confirmAction({
                                title: "Xóa bài tập lớp?",
                                message: "Bài tập sẽ bị gỡ khỏi danh sách bài giao của lớp học.",
                                confirmLabel: "Xóa bài tập",
                                onConfirm: async () => {
                                  await api.apiCall("learning", `/api/classroom-assignments/${a.id}`, { method: "DELETE" });
                                  showToast("Đã xóa bài tập.", "success");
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

      {sectionDrawer ? (
        <SectionFormDrawer
          key={sectionDrawer.item?.id || "new-sec"}
          open
          existing={sectionDrawer.item || null}
          classrooms={classrooms}
          defaultClassId={selectedClass}
          api={api}
          onClose={() => setSectionDrawer(null)}
          onSaved={onRefresh}
          showToast={showToast}
        />
      ) : null}

      {lessonDrawer ? (
        <LessonFormDrawer
          key={lessonDrawer.item?.id || `new-lesson-${lessonDrawer.sectionId}`}
          open
          existing={lessonDrawer.item || null}
          sectionId={lessonDrawer.sectionId}
          api={api}
          onClose={() => setLessonDrawer(null)}
          onSaved={onRefresh}
          showToast={showToast}
        />
      ) : null}

      {scheduleDrawer ? (
        <ClassScheduleFormDrawer
          key={scheduleDrawer.item?.id || "new-cs"}
          open
          existing={scheduleDrawer.item || null}
          classrooms={classrooms}
          api={api}
          onClose={() => setScheduleDrawer(null)}
          onSaved={onRefresh}
          showToast={showToast}
        />
      ) : null}

      {assignmentDrawer ? (
        <AssignmentFormDrawer
          key={assignmentDrawer.item?.id || "new-asg"}
          open
          existing={assignmentDrawer.item || null}
          classrooms={classrooms}
          mockExams={mockExams}
          api={api}
          onClose={() => setAssignmentDrawer(null)}
          onSaved={onRefresh}
          showToast={showToast}
        />
      ) : null}
    </>
  );
}
