// Phân hệ 1: Tổng quan vận hành (React)

import { useState } from "react";
import { Icon } from "../components/Icons.jsx";
import { EmptyState, StatusBadge } from "../components/Primitives.jsx";
import { formatDateTime, formatDuration } from "../lib/formatters.js";

export function OverviewView({ data, lookups, api, onRefresh, onNavigate, showToast }) {
  const [busyId, setBusyId] = useState(null);
  const { classrooms, classroomMembers, examSchedules, examAttempts, questions, mockExams } = data;

  const activeClassrooms = classrooms.filter((c) => c.isActive !== false).length;
  const approvedMembersCount = classroomMembers.filter((m) => m.status === "APPROVED").length;
  const pendingMembers = classroomMembers.filter((m) => m.status === "PENDING");
  const ongoingExams = examSchedules.filter((s) => s.status === "ONGOING");
  const scheduledExamsCount = examSchedules.filter((s) => s.status === "SCHEDULED").length;
  const inProgressCount = examAttempts.filter((a) => a.status === "IN_PROGRESS").length;
  const submittedAttempts = examAttempts.filter((a) => a.status === "SUBMITTED");

  const avgScore = submittedAttempts.length
    ? (submittedAttempts.reduce((sum, a) => sum + Number(a.score || 0), 0) / submittedAttempts.length).toFixed(2)
    : "—";

  const recentAttempts = [...examAttempts]
    .sort((a, b) => String(b.startedAt || "").localeCompare(String(a.startedAt || "")))
    .slice(0, 6);

  const handleQuickStatus = async (memberId, status) => {
    setBusyId(memberId);
    try {
      await api.apiCall("learning", `/api/classroom-members/${memberId}/status`, {
        method: "PATCH",
        body: { status },
      });
      showToast(status === "APPROVED" ? "Đã duyệt sinh viên vào lớp." : "Đã chặn thành viên khỏi lớp.", "success");
      await onRefresh();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Tổng quan vận hành</h1>
          <p className="page-desc">
            Theo dõi nhanh trạng thái lớp học, yêu cầu chờ duyệt và kỳ thi đang diễn ra trên 3 service LTW3.
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-secondary" onClick={() => onNavigate("exams")}>
            <Icon name="exam" size="sm" /> Ngân hàng đề ({questions.length} câu · {mockExams.length} đề)
          </button>
          <button type="button" className="btn btn-primary" onClick={() => onNavigate("classrooms")}>
            <Icon name="plus" size="sm" /> Quản lý lớp học
          </button>
        </div>
      </div>

      <section className="metric-strip" aria-label="Chỉ số vận hành nhanh">
        <button type="button" className="metric-cell" onClick={() => onNavigate("classrooms")}>
          <span className="metric-label">Lớp học đang mở</span>
          <span className="metric-value">{activeClassrooms}</span>
          <span className="metric-sub">
            Tổng {classrooms.length} lớp · {approvedMembersCount} sinh viên đã duyệt
          </span>
        </button>

        <button type="button" className="metric-cell" onClick={() => onNavigate("classrooms", "members")}>
          <span className="metric-label">
            <span>Yêu cầu vào lớp</span>
            {pendingMembers.length > 0 ? <StatusBadge value="PENDING" /> : null}
          </span>
          <span className="metric-value">{pendingMembers.length}</span>
          <span className="metric-sub">
            {pendingMembers.length > 0 ? "Cần giảng viên xét duyệt" : "Không có yêu cầu tồn đọng"}
          </span>
        </button>

        <button type="button" className="metric-cell" onClick={() => onNavigate("schedules")}>
          <span className="metric-label">
            <span>Lịch thi đang mở</span>
            {ongoingExams.length > 0 ? <StatusBadge value="ONGOING" /> : null}
          </span>
          <span className="metric-value">{ongoingExams.length}</span>
          <span className="metric-sub">
            {scheduledExamsCount} lịch sắp mở · {inProgressCount} thí sinh đang thi
          </span>
        </button>

        <button type="button" className="metric-cell" onClick={() => onNavigate("schedules", "attempts")}>
          <span className="metric-label">Điểm trung bình bài nộp</span>
          <span className="metric-value">{avgScore}</span>
          <span className="metric-sub">
            {submittedAttempts.length} lượt đã nộp / {examAttempts.length} tổng lượt thi
          </span>
        </button>
      </section>

      <div className="split-grid">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Hàng đợi duyệt vào lớp</h2>
              <p className="panel-subtitle">Xét duyệt nhanh yêu cầu tham gia lớp trạng thái PENDING</p>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onNavigate("classrooms", "members")}>
              Xem tất cả
            </button>
          </div>

          {pendingMembers.length === 0 ? (
            <EmptyState
              title="Không còn yêu cầu chờ duyệt"
              description="Mọi yêu cầu tham gia lớp của sinh viên đã được xử lý."
            />
          ) : (
            <div className="queue-list">
              {pendingMembers.map((m) => (
                <div className="queue-row" key={m.id}>
                  <div>
                    <div className="cell-primary">{lookups.userShort(m.studentId)}</div>
                    <div className="cell-secondary">
                      Xin vào <strong>{lookups.classroomName(m.classroomId)}</strong> · {formatDateTime(m.joinedAt)}
                    </div>
                  </div>
                  <div className="row-actions">
                    <button
                      type="button"
                      className="btn btn-success-soft btn-sm"
                      disabled={busyId === m.id}
                      onClick={() => handleQuickStatus(m.id, "APPROVED")}
                    >
                      <Icon name="check" size="sm" /> Duyệt vào lớp
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger-soft btn-sm"
                      disabled={busyId === m.id}
                      onClick={() => handleQuickStatus(m.id, "BLOCKED")}
                    >
                      Chặn
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Lịch thi đang mở &amp; sắp tới</h2>
              <p className="panel-subtitle">Giám sát khung giờ mở phòng thi trực tuyến</p>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onNavigate("schedules")}>
              Quản lý lịch thi
            </button>
          </div>

          {examSchedules.length === 0 ? (
            <EmptyState
              title="Chưa có lịch thi nào"
              description="Tạo lịch thi mới từ ngân hàng đề thi mẫu để mở ca thi."
            />
          ) : (
            <div className="queue-list">
              {examSchedules.slice(0, 4).map((sch) => (
                <div className="queue-row" key={sch.id}>
                  <div>
                    <div className="cell-primary">{sch.title}</div>
                    <div className="cell-secondary tabular">
                      {lookups.subjectCode(sch.subjectId)} · {lookups.classroomName(sch.classroomId)} ·{" "}
                      {formatDateTime(sch.startAt)} → {formatDateTime(sch.endAt)}
                    </div>
                  </div>
                  <StatusBadge value={sch.status} />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Lượt thi gần đây</h2>
            <p className="panel-subtitle">Theo dõi trạng thái làm bài và kết quả chấm điểm tự động</p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => onNavigate("schedules", "attempts")}>
            Mở danh sách lượt thi
          </button>
        </div>

        {recentAttempts.length === 0 ? (
          <EmptyState
            title="Chưa có lượt thi nào"
            description="Lượt làm bài của sinh viên sẽ hiển thị tại đây ngay khi bắt đầu."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Sinh viên</th>
                  <th>Đề thi</th>
                  <th>Chế độ</th>
                  <th>Trạng thái</th>
                  <th className="col-num">Câu đúng</th>
                  <th className="col-num">Điểm</th>
                  <th className="col-num">Thời gian</th>
                </tr>
              </thead>
              <tbody>
                {recentAttempts.map((a) => (
                  <tr key={a.id}>
                    <td className="cell-primary">{lookups.userShort(a.studentId)}</td>
                    <td>{lookups.mockExamTitle(a.mockExamId)}</td>
                    <td><StatusBadge value={a.mode} /></td>
                    <td><StatusBadge value={a.status} /></td>
                    <td className="col-num">{a.totalCorrect ?? 0}/{a.totalQuestions ?? 0}</td>
                    <td className="col-num mono"><strong>{Number(a.score ?? 0).toFixed(2)}</strong></td>
                    <td className="col-num">{formatDuration(a.durationSeconds)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
