// Phân hệ 3: Môn học, Lớp học & Thành viên lớp (classroom-learning-service:8082)

import { useState } from "react";
import { Icon } from "../components/Icons.jsx";
import { CodePill, Drawer, EmptyState, ProgressBar, StatusBadge } from "../components/Primitives.jsx";
import { formatDateTime } from "../lib/formatters.js";

function ClassroomFormDrawer({ open, existing, subjects, teachers, defaultTeacherId, api, onClose, onSaved, showToast }) {
  const isEdit = Boolean(existing);
  const [name, setName] = useState(existing?.name || "");
  const [subjectId, setSubjectId] = useState(String(existing?.subjectId || subjects[0]?.id || ""));
  const [teacherId, setTeacherId] = useState(String(existing?.teacherId || defaultTeacherId || teachers[0]?.id || ""));
  const [joinCode, setJoinCode] = useState(existing?.joinCode || "");
  const [description, setDescription] = useState(existing?.description || "");
  const [isActive, setIsActive] = useState(existing ? existing.isActive !== false : true);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      name: name.trim(),
      subjectId: Number(subjectId),
      teacherId: Number(teacherId),
      joinCode: joinCode.trim().toUpperCase(),
      description: description.trim(),
      isActive,
    };
    try {
      if (isEdit) await api.apiCall("learning", `/api/classrooms/${existing.id}`, { method: "PUT", body: payload });
      else await api.apiCall("learning", "/api/classrooms", { method: "POST", body: payload });
      showToast(isEdit ? "Đã cập nhật lớp học." : "Đã tạo lớp học mới.", "success");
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
      title={isEdit ? `Chỉnh sửa lớp "${existing.name}"` : "Tạo lớp học mới"}
      subtitle="Mã tham gia joinCode dài 4–10 ký tự chữ hoặc số (không khoảng trắng)"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Hủy</button>
          <button type="submit" form="classroom-form" className="btn btn-primary" disabled={saving}>
            {saving ? "Đang lưu..." : isEdit ? "Lưu thay đổi" : "Tạo lớp học"}
          </button>
        </>
      }
    >
      <form id="classroom-form" className="form-stack" onSubmit={handleSubmit}>
        <div className="field">
          <label className="field-label">Tên lớp học <span className="req">*</span></label>
          <input className="input" required value={name} onChange={(e) => setName(e.target.value)} placeholder="LTW3 - Nhóm 03" />
        </div>
        <div className="form-grid-2">
          <div className="field">
            <label className="field-label">Môn học <span className="req">*</span></label>
            <select className="select" required value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label className="field-label">Giảng viên <span className="req">*</span></label>
            <select className="select" required value={teacherId} onChange={(e) => setTeacherId(e.target.value)}>
              {teachers.map((t) => <option key={t.id} value={t.id}>{t.fullName}</option>)}
            </select>
          </div>
        </div>
        <div className="field">
          <label className="field-label">Mã tham gia lớp (joinCode) <span className="req">*</span></label>
          <input className="input mono" required pattern="[A-Za-z0-9]{4,10}" value={joinCode} onChange={(e) => setJoinCode(e.target.value)} placeholder="LTW303" />
        </div>
        <div className="field">
          <label className="field-label">Mô tả lớp học</label>
          <textarea className="textarea" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <label className="checkbox-row">
          <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
          <span>Mở lớp cho sinh viên tham gia</span>
        </label>
      </form>
    </Drawer>
  );
}

function SubjectFormDrawer({ open, existing, api, onClose, onSaved, showToast }) {
  const isEdit = Boolean(existing);
  const [code, setCode] = useState(existing?.code || "");
  const [name, setName] = useState(existing?.name || "");
  const [description, setDescription] = useState(existing?.description || "");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = { code: code.trim().toUpperCase(), name: name.trim(), description: description.trim() };
    try {
      if (isEdit) await api.apiCall("learning", `/api/subjects/${existing.id}`, { method: "PUT", body: payload });
      else await api.apiCall("learning", "/api/subjects", { method: "POST", body: payload });
      showToast("Đã lưu môn học.", "success");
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
      title={isEdit ? `Chỉnh sửa môn ${existing.code}` : "Thêm môn học mới"}
      subtitle="Mã môn gồm 2–50 ký tự chữ, số, dấu gạch dưới hoặc gạch ngang"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Hủy</button>
          <button type="submit" form="subject-form" className="btn btn-primary" disabled={saving}>
            {saving ? "Đang lưu..." : isEdit ? "Lưu thay đổi" : "Thêm môn học"}
          </button>
        </>
      }
    >
      <form id="subject-form" className="form-stack" onSubmit={handleSubmit}>
        <div className="field">
          <label className="field-label">Mã môn học <span className="req">*</span></label>
          <input className="input mono" required pattern="[A-Za-z0-9_-]{2,50}" value={code} onChange={(e) => setCode(e.target.value)} placeholder="WEB302" />
        </div>
        <div className="field">
          <label className="field-label">Tên môn học <span className="req">*</span></label>
          <input className="input" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Kiến trúc Microservices" />
        </div>
        <div className="field">
          <label className="field-label">Mô tả học phần</label>
          <textarea className="textarea" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
      </form>
    </Drawer>
  );
}

function AddMemberDrawer({ open, classrooms, students, api, onClose, onSaved, showToast }) {
  const [classroomId, setClassroomId] = useState(String(classrooms[0]?.id || ""));
  const [studentId, setStudentId] = useState(String(students[0]?.id || ""));
  const [status, setStatus] = useState("APPROVED");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.apiCall("learning", "/api/classroom-members", {
        method: "POST",
        body: { classroomId: Number(classroomId), studentId: Number(studentId), status, progressPercent: 0 },
      });
      showToast("Đã thêm sinh viên vào lớp.", "success");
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
      title="Thêm sinh viên vào lớp học"
      subtitle="Giảng viên/ADMIN có thể thêm trực tiếp sinh viên ở trạng thái APPROVED"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Hủy</button>
          <button type="submit" form="member-form" className="btn btn-primary" disabled={saving}>
            {saving ? "Đang lưu..." : "Thêm vào lớp"}
          </button>
        </>
      }
    >
      <form id="member-form" className="form-stack" onSubmit={handleSubmit}>
        <div className="field">
          <label className="field-label">Lớp học <span className="req">*</span></label>
          <select className="select" required value={classroomId} onChange={(e) => setClassroomId(e.target.value)}>
            {classrooms.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.joinCode})</option>)}
          </select>
        </div>
        <div className="field">
          <label className="field-label">Sinh viên <span className="req">*</span></label>
          <select className="select" required value={studentId} onChange={(e) => setStudentId(e.target.value)}>
            {students.map((s) => <option key={s.id} value={s.id}>{s.fullName} (@{s.username})</option>)}
          </select>
        </div>
        <div className="field">
          <label className="field-label">Trạng thái ban đầu</label>
          <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="APPROVED">Đã duyệt (APPROVED)</option>
            <option value="PENDING">Chờ duyệt (PENDING)</option>
          </select>
        </div>
      </form>
    </Drawer>
  );
}

export function ClassroomsView({ data, session, lookups, api, activeTab, onChangeTab, onRefresh, confirmAction, showToast, onCopy }) {
  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [memberClassFilter, setMemberClassFilter] = useState("");
  const [memberStatusFilter, setMemberStatusFilter] = useState("");

  const [classDrawer, setClassDrawer] = useState(null);
  const [subjectDrawer, setSubjectDrawer] = useState(null);
  const [memberDrawerOpen, setMemberDrawerOpen] = useState(false);
  const [overviewState, setOverviewState] = useState({ open: false, loading: false, data: null });

  const { classrooms, subjects, classroomMembers, users } = data;
  const tab = activeTab || "classrooms";
  const pendingCount = classroomMembers.filter((m) => m.status === "PENDING").length;
  const teachers = users.filter((u) => u.roleName === "TEACHER" || u.roleName === "ADMIN");
  const students = users.filter((u) => u.roleName === "STUDENT");

  const q = search.trim().toLowerCase();
  const filteredClassrooms = classrooms.filter((c) => {
    if (subjectFilter && String(c.subjectId) !== subjectFilter) return false;
    if (q && !`${c.name} ${c.joinCode} ${lookups.subjectName(c.subjectId)}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const filteredMembers = classroomMembers.filter((m) => {
    if (memberClassFilter && String(m.classroomId) !== memberClassFilter) return false;
    if (memberStatusFilter && m.status !== memberStatusFilter) return false;
    return true;
  });

  const openOverview = async (classroomId) => {
    setOverviewState({ open: true, loading: true, data: null });
    try {
      const ov = await api.apiCall("learning", `/api/classrooms/${classroomId}/overview`);
      setOverviewState({ open: true, loading: false, data: ov });
    } catch (err) {
      setOverviewState({ open: false, loading: false, data: null });
      showToast(err.message, "error");
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Môn học &amp; Lớp học</h1>
          <p className="page-desc">
            Quản lý danh mục môn học, mã tham gia lớp (<span className="mono">joinCode</span>) và duyệt danh sách sinh viên.
          </p>
        </div>
        <div className="page-actions">
          {tab === "classrooms" ? (
            <button type="button" className="btn btn-primary" onClick={() => setClassDrawer({ mode: "create" })}>
              <Icon name="plus" size="sm" /> Tạo lớp học
            </button>
          ) : tab === "subjects" ? (
            <button type="button" className="btn btn-primary" onClick={() => setSubjectDrawer({ mode: "create" })}>
              <Icon name="plus" size="sm" /> Thêm môn học
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => setMemberDrawerOpen(true)}>
              <Icon name="plus" size="sm" /> Thêm sinh viên vào lớp
            </button>
          )}
        </div>
      </div>

      <div className="tab-bar" role="tablist">
        <button type="button" className="tab-btn" role="tab" aria-selected={tab === "classrooms"} onClick={() => onChangeTab("classrooms")}>
          Lớp học <span className="tab-count">{classrooms.length}</span>
        </button>
        <button type="button" className="tab-btn" role="tab" aria-selected={tab === "subjects"} onClick={() => onChangeTab("subjects")}>
          Môn học <span className="tab-count">{subjects.length}</span>
        </button>
        <button type="button" className="tab-btn" role="tab" aria-selected={tab === "members"} onClick={() => onChangeTab("members")}>
          Thành viên lớp <span className="tab-count">{classroomMembers.length}{pendingCount ? ` · ${pendingCount} chờ` : ""}</span>
        </button>
      </div>

      {tab === "classrooms" ? (
        <section className="panel">
          <div className="table-toolbar">
            <div className="toolbar-filters">
              <div className="search-box">
                <Icon name="search" size="sm" />
                <input
                  type="search"
                  className="input search-input"
                  data-search-input
                  placeholder="Tìm theo tên lớp hoặc joinCode (phím /)"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <select className="select filter-select" value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} aria-label="Lọc theo môn học">
                <option value="">Tất cả môn học</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}
              </select>
            </div>
          </div>

          {filteredClassrooms.length === 0 ? (
            <EmptyState
              title="Chưa có lớp học nào khớp bộ lọc"
              description="Tạo lớp học mới hoặc xóa điều kiện tìm kiếm để xem toàn bộ danh sách."
            />
          ) : (
            <>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Tên lớp học</th>
                      <th>Môn học</th>
                      <th>Giảng viên</th>
                      <th>Mã tham gia</th>
                      <th className="col-num">Sinh viên</th>
                      <th>Trạng thái</th>
                      <th className="col-actions">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredClassrooms.map((c) => {
                      const approved = classroomMembers.filter((m) => m.classroomId === c.id && m.status === "APPROVED").length;
                      const pending = classroomMembers.filter((m) => m.classroomId === c.id && m.status === "PENDING").length;
                      return (
                        <tr key={c.id}>
                          <td>
                            <div className="cell-primary">{c.name}</div>
                            <div className="cell-secondary cell-clamp">{c.description || "Không có mô tả"}</div>
                          </td>
                          <td><CodePill code={lookups.subjectCode(c.subjectId)} /></td>
                          <td>{lookups.userShort(c.teacherId)}</td>
                          <td><CodePill code={c.joinCode} onCopy={(code) => onCopy(code, "Đã sao chép mã lớp")} /></td>
                          <td className="col-num">
                            {approved}{pending > 0 ? <> <span className="badge badge-warning">+{pending} chờ</span></> : null}
                          </td>
                          <td>{c.isActive !== false ? <StatusBadge value="APPROVED" label="Đang mở" /> : <StatusBadge value="CLOSED" label="Đã đóng" />}</td>
                          <td className="col-actions">
                            <div className="row-actions">
                              <button type="button" className="btn btn-secondary btn-sm" onClick={() => openOverview(c.id)}>Tổng quan</button>
                              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setClassDrawer({ mode: "edit", item: c })}>Sửa</button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-icon btn-sm"
                                aria-label="Xóa lớp học"
                                onClick={() =>
                                  confirmAction({
                                    title: `Xóa lớp "${c.name}"?`,
                                    message: "Xóa lớp học sẽ xóa theo các chương học, bài học, lịch học, bài tập và danh sách thành viên thuộc lớp này.",
                                    confirmLabel: "Xóa lớp học",
                                    onConfirm: async () => {
                                      await api.apiCall("learning", `/api/classrooms/${c.id}`, { method: "DELETE" });
                                      showToast(`Đã xóa lớp ${c.name}.`, "success");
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
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="table-footer">
                <span>Hiển thị {filteredClassrooms.length} / {classrooms.length} lớp học</span>
                <span>Nguồn: /api/classrooms</span>
              </div>
            </>
          )}
        </section>
      ) : null}

      {tab === "subjects" ? (
        <section className="panel">
          {subjects.length === 0 ? (
            <EmptyState title="Chưa có môn học nào" description="Thêm môn học đầu tiên để bắt đầu mở lớp và biên soạn ngân hàng câu hỏi." />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Mã môn</th>
                    <th>Tên môn học</th>
                    <th>Mô tả</th>
                    <th className="col-num">Số lớp</th>
                    <th className="col-actions">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {subjects.map((s) => (
                    <tr key={s.id}>
                      <td><CodePill code={s.code} /></td>
                      <td className="cell-primary">{s.name}</td>
                      <td><div className="cell-secondary cell-clamp">{s.description || "—"}</div></td>
                      <td className="col-num">{classrooms.filter((c) => c.subjectId === s.id).length}</td>
                      <td className="col-actions">
                        <div className="row-actions">
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSubjectDrawer({ mode: "edit", item: s })}>Sửa</button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon btn-sm"
                            aria-label="Xóa môn học"
                            onClick={() =>
                              confirmAction({
                                title: `Xóa môn học ${s.code}?`,
                                message: `Chỉ xóa được môn "${s.name}" khi không còn lớp học nào tham chiếu.`,
                                confirmLabel: "Xóa môn học",
                                onConfirm: async () => {
                                  await api.apiCall("learning", `/api/subjects/${s.id}`, { method: "DELETE" });
                                  showToast(`Đã xóa môn ${s.code}.`, "success");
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

      {tab === "members" ? (
        <section className="panel">
          <div className="table-toolbar">
            <div className="toolbar-filters">
              <select className="select filter-select" value={memberClassFilter} onChange={(e) => setMemberClassFilter(e.target.value)} aria-label="Lọc theo lớp">
                <option value="">Tất cả lớp học</option>
                {classrooms.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <select className="select filter-select" value={memberStatusFilter} onChange={(e) => setMemberStatusFilter(e.target.value)} aria-label="Lọc trạng thái duyệt">
                <option value="">Mọi trạng thái</option>
                <option value="PENDING">Chờ duyệt (PENDING)</option>
                <option value="APPROVED">Đã duyệt (APPROVED)</option>
                <option value="BLOCKED">Đã chặn (BLOCKED)</option>
              </select>
            </div>
          </div>

          {filteredMembers.length === 0 ? (
            <EmptyState title="Không có thành viên nào khớp bộ lọc" description="Thử chọn lớp khác hoặc chuyển bộ lọc trạng thái về tất cả." />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Sinh viên</th>
                    <th>Lớp học</th>
                    <th>Trạng thái</th>
                    <th>Tiến độ học</th>
                    <th>Ngày tham gia</th>
                    <th className="col-actions">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMembers.map((m) => (
                    <tr key={m.id}>
                      <td className="cell-primary">{lookups.userShort(m.studentId)}</td>
                      <td>{lookups.classroomName(m.classroomId)}</td>
                      <td><StatusBadge value={m.status} /></td>
                      <td><ProgressBar percent={m.progressPercent} /></td>
                      <td className="tabular">{formatDateTime(m.joinedAt)}</td>
                      <td className="col-actions">
                        <div className="row-actions">
                          {m.status !== "APPROVED" ? (
                            <button
                              type="button"
                              className="btn btn-success-soft btn-sm"
                              onClick={async () => {
                                try {
                                  await api.apiCall("learning", `/api/classroom-members/${m.id}/status`, { method: "PATCH", body: { status: "APPROVED" } });
                                  showToast("Đã duyệt sinh viên vào lớp.", "success");
                                  await onRefresh();
                                } catch (err) {
                                  showToast(err.message, "error");
                                }
                              }}
                            >
                              Duyệt vào lớp
                            </button>
                          ) : null}
                          {m.status !== "BLOCKED" ? (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={async () => {
                                try {
                                  await api.apiCall("learning", `/api/classroom-members/${m.id}/status`, { method: "PATCH", body: { status: "BLOCKED" } });
                                  showToast("Đã chặn thành viên.", "success");
                                  await onRefresh();
                                } catch (err) {
                                  showToast(err.message, "error");
                                }
                              }}
                            >
                              Chặn
                            </button>
                          ) : null}
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon btn-sm"
                            aria-label="Xóa thành viên khỏi lớp"
                            onClick={() =>
                              confirmAction({
                                title: "Xóa sinh viên khỏi lớp?",
                                message: "Sinh viên sẽ không còn quyền truy cập tài liệu và bài tập của lớp này.",
                                confirmLabel: "Xóa khỏi lớp",
                                onConfirm: async () => {
                                  await api.apiCall("learning", `/api/classroom-members/${m.id}`, { method: "DELETE" });
                                  showToast("Đã xóa thành viên khỏi lớp.", "success");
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
        open={overviewState.open}
        title={overviewState.data?.classroom?.name || "Đang tải tổng quan lớp học..."}
        subtitle={
          overviewState.data
            ? `${overviewState.data.subject ? `${overviewState.data.subject.code} — ${overviewState.data.subject.name}` : ""} · Mã lớp ${overviewState.data.classroom.joinCode}`
            : ""
        }
        onClose={() => setOverviewState({ open: false, loading: false, data: null })}
        footer={<button type="button" className="btn btn-secondary" onClick={() => setOverviewState({ open: false, loading: false, data: null })}>Đóng</button>}
      >
        {overviewState.loading || !overviewState.data ? (
          <div className="form-stack">
            <div className="skeleton-line" style={{ width: "60%" }} />
            <div className="skeleton-line" style={{ width: "90%" }} />
          </div>
        ) : (
          <>
            <div className="kv-list">
              <div>
                <div className="kv-item-label">Giảng viên phụ trách</div>
                <div className="kv-item-value">{lookups.userShort(overviewState.data.classroom.teacherId)}</div>
              </div>
              <div>
                <div className="kv-item-label">Thành viên đã duyệt</div>
                <div className="kv-item-value tabular">{overviewState.data.approvedMemberCount ?? 0} sinh viên</div>
              </div>
              <div>
                <div className="kv-item-label">Số chương / bài học</div>
                <div className="kv-item-value tabular">
                  {(overviewState.data.sections || []).length} chương ·{" "}
                  {(overviewState.data.sections || []).reduce((s, item) => s + (item.lessons?.length || 0), 0)} bài
                </div>
              </div>
              <div>
                <div className="kv-item-label">Lịch học &amp; Bài tập</div>
                <div className="kv-item-value tabular">
                  {(overviewState.data.schedules || []).length} buổi · {(overviewState.data.assignments || []).length} bài tập
                </div>
              </div>
            </div>

            <div className="drawer-section-title">Cây chương trình học</div>
            {(overviewState.data.sections || []).length === 0 ? (
              <p className="cell-secondary">Chưa có chương học nào.</p>
            ) : (
              overviewState.data.sections.map((item) => (
                <div className="answer-item" key={item.section.id}>
                  <div className="cell-primary">{item.section.title}</div>
                  <div className="cell-secondary">
                    {item.lessons?.length
                      ? item.lessons.map((l) => <div key={l.id}>• {l.title}</div>)
                      : "Chưa có bài học"}
                  </div>
                </div>
              ))
            )}

            <div className="drawer-section-title">Bài tập đã giao ({(overviewState.data.assignments || []).length})</div>
            {(overviewState.data.assignments || []).length === 0 ? (
              <p className="cell-secondary">Chưa có bài tập nào.</p>
            ) : (
              overviewState.data.assignments.map((a) => (
                <div className="answer-item" key={a.id}>
                  <div className="cell-primary">{a.title}</div>
                  <div className="cell-secondary tabular">
                    Hạn nộp: {formatDateTime(a.deadline)} · Tối đa {a.maxAttempts} lượt
                  </div>
                </div>
              ))
            )}
          </>
        )}
      </Drawer>

      {classDrawer ? (
        <ClassroomFormDrawer
          key={classDrawer.item?.id || "new-class"}
          open
          existing={classDrawer.item || null}
          subjects={subjects}
          teachers={teachers}
          defaultTeacherId={session.user?.id}
          api={api}
          onClose={() => setClassDrawer(null)}
          onSaved={onRefresh}
          showToast={showToast}
        />
      ) : null}

      {subjectDrawer ? (
        <SubjectFormDrawer
          key={subjectDrawer.item?.id || "new-sub"}
          open
          existing={subjectDrawer.item || null}
          api={api}
          onClose={() => setSubjectDrawer(null)}
          onSaved={onRefresh}
          showToast={showToast}
        />
      ) : null}

      {memberDrawerOpen ? (
        <AddMemberDrawer
          open
          classrooms={classrooms}
          students={students}
          api={api}
          onClose={() => setMemberDrawerOpen(false)}
          onSaved={onRefresh}
          showToast={showToast}
        />
      ) : null}
    </>
  );
}
