// Phân hệ 7: Bảng xếp hạng, Thống kê chuyên đề & Thông báo (exam-service:8083)

import { useState } from "react";
import { Icon } from "../components/Icons.jsx";
import { CodePill, Drawer, EmptyState, ProgressBar, StatusBadge } from "../components/Primitives.jsx";
import { formatDateTime } from "../lib/formatters.js";

function SendNotificationDrawer({ open, users, api, onClose, onSaved, showToast }) {
  const [userId, setUserId] = useState(String(users[0]?.id || ""));
  const [type, setType] = useState("SYSTEM");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.apiCall("exam", "/api/notifications", {
        method: "POST",
        body: { userId: Number(userId), type, title: title.trim(), message: message.trim() },
      });
      showToast("Đã gửi thông báo thành công.", "success");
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
      title="Gửi thông báo mới"
      subtitle="Gửi thông báo nhắc lịch thi, bài tập hoặc tin hệ thống tới người dùng"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Hủy</button>
          <button type="submit" form="notif-form" className="btn btn-primary" disabled={saving}>
            {saving ? "Đang gửi..." : "Gửi thông báo"}
          </button>
        </>
      }
    >
      <form id="notif-form" className="form-stack" onSubmit={handleSubmit}>
        <div className="form-grid-2">
          <div className="field">
            <label className="field-label">Người nhận <span className="req">*</span></label>
            <select className="select" required value={userId} onChange={(e) => setUserId(e.target.value)}>
              {users.map((u) => <option key={u.id} value={u.id}>{u.fullName} ({u.roleName})</option>)}
            </select>
          </div>
          <div className="field">
            <label className="field-label">Phân loại</label>
            <select className="select" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="SYSTEM">Hệ thống (SYSTEM)</option>
              <option value="SCHEDULE">Lịch thi (SCHEDULE)</option>
              <option value="ASSIGNMENT">Bài tập (ASSIGNMENT)</option>
              <option value="EXAM_RESULT">Kết quả thi (EXAM_RESULT)</option>
            </select>
          </div>
        </div>
        <div className="field">
          <label className="field-label">Tiêu đề thông báo <span className="req">*</span></label>
          <input className="input" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Nhắc lịch thi giữa kỳ LTW3" />
        </div>
        <div className="field">
          <label className="field-label">Nội dung chi tiết <span className="req">*</span></label>
          <textarea className="textarea" required value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Nhập nội dung cần thông báo..." />
        </div>
      </form>
    </Drawer>
  );
}

export function InsightsView({ data, lookups, api, activeTab, onChangeTab, onRefresh, confirmAction, showToast }) {
  const { leaderboard, topicStats, notifications, mockExams, subjects, users } = data;
  const tab = activeTab || "leaderboard";
  const unreadNotifs = notifications.filter((n) => !n.isRead).length;

  const [examFilter, setExamFilter] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [readFilter, setReadFilter] = useState("");
  const [notifDrawerOpen, setNotifDrawerOpen] = useState(false);

  const rankedList = leaderboard
    .filter((l) => !examFilter || l.mockExamId === examFilter)
    .sort((a, b) => Number(b.bestScore || 0) - Number(a.bestScore || 0));

  const filteredStats = topicStats.filter((s) => !subjectFilter || String(s.subjectId) === subjectFilter);

  const filteredNotifs = notifications.filter((n) => {
    if (readFilter === "false") return !n.isRead;
    if (readFilter === "true") return Boolean(n.isRead);
    return true;
  });

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Xếp hạng, Thống kê &amp; Thông báo</h1>
          <p className="page-desc">
            Đánh giá năng lực sinh viên theo từng chuyên đề, bảng xếp hạng điểm cao và gửi thông báo lớp học, lịch thi.
          </p>
        </div>
        <div className="page-actions">
          {tab === "notifications" ? (
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={async () => {
                  try {
                    await api.apiCall("exam", "/api/notifications/read-all", { method: "PATCH" });
                    showToast("Đã đánh dấu đọc toàn bộ thông báo của bạn.", "success");
                    await onRefresh();
                  } catch (err) {
                    showToast(err.message, "error");
                  }
                }}
              >
                Đánh dấu đã đọc hết
              </button>
              <button type="button" className="btn btn-primary" onClick={() => setNotifDrawerOpen(true)}>
                <Icon name="plus" size="sm" /> Gửi thông báo
              </button>
            </>
          ) : null}
        </div>
      </div>

      <div className="tab-bar" role="tablist">
        <button type="button" className="tab-btn" role="tab" aria-selected={tab === "leaderboard"} onClick={() => onChangeTab("leaderboard")}>
          Bảng xếp hạng <span className="tab-count">{leaderboard.length}</span>
        </button>
        <button type="button" className="tab-btn" role="tab" aria-selected={tab === "topic-stats"} onClick={() => onChangeTab("topic-stats")}>
          Thống kê chuyên đề <span className="tab-count">{topicStats.length}</span>
        </button>
        <button type="button" className="tab-btn" role="tab" aria-selected={tab === "notifications"} onClick={() => onChangeTab("notifications")}>
          Thông báo <span className="tab-count">{notifications.length}{unreadNotifs ? ` · ${unreadNotifs} mới` : ""}</span>
        </button>
      </div>

      {tab === "leaderboard" ? (
        <section className="panel">
          <div className="table-toolbar">
            <div className="toolbar-filters">
              <select className="select filter-select" value={examFilter} onChange={(e) => setExamFilter(e.target.value)} aria-label="Lọc theo đề thi">
                <option value="">Tất cả đề thi mẫu</option>
                {mockExams.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
              </select>
            </div>
          </div>

          {rankedList.length === 0 ? (
            <EmptyState title="Chưa có dữ liệu xếp hạng" description="Điểm cao nhất sẽ tự động cập nhật sau khi sinh viên nộp bài." />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="col-num" style={{ width: 68 }}>Hạng</th>
                    <th>Sinh viên</th>
                    <th>Đề thi</th>
                    <th className="col-num">Điểm cao nhất</th>
                    <th>Cập nhật lúc</th>
                  </tr>
                </thead>
                <tbody>
                  {rankedList.map((row, idx) => (
                    <tr key={row.id}>
                      <td className="col-num mono"><strong>#{idx + 1}</strong></td>
                      <td className="cell-primary">{lookups.userShort(row.studentId)}</td>
                      <td>{lookups.mockExamTitle(row.mockExamId)}</td>
                      <td className="col-num mono"><strong>{Number(row.bestScore ?? 0).toFixed(2)}</strong></td>
                      <td className="tabular">{formatDateTime(row.updatedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}

      {tab === "topic-stats" ? (
        <section className="panel">
          <div className="table-toolbar">
            <div className="toolbar-filters">
              <select className="select filter-select" value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} aria-label="Lọc theo môn học">
                <option value="">Tất cả môn học</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}
              </select>
            </div>
          </div>

          {filteredStats.length === 0 ? (
            <EmptyState title="Chưa có thống kê chuyên đề" description="Thống kê tỷ lệ đúng theo chuyên đề được tổng hợp tự động từ các lượt thi." />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Sinh viên</th>
                    <th>Môn</th>
                    <th>Chuyên đề (sectionTag)</th>
                    <th className="col-num">Đã làm</th>
                    <th className="col-num">Trả lời đúng</th>
                    <th>Tỷ lệ chính xác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStats.map((st) => (
                    <tr key={st.id}>
                      <td className="cell-primary">{lookups.userShort(st.studentId)}</td>
                      <td><CodePill code={lookups.subjectCode(st.subjectId)} /></td>
                      <td>{st.sectionTag}</td>
                      <td className="col-num">{st.totalAttempted}</td>
                      <td className="col-num">{st.totalCorrect}</td>
                      <td><ProgressBar percent={st.accuracyRate} semantic /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}

      {tab === "notifications" ? (
        <section className="panel">
          <div className="table-toolbar">
            <div className="toolbar-filters">
              <select className="select filter-select" value={readFilter} onChange={(e) => setReadFilter(e.target.value)} aria-label="Lọc trạng thái đã đọc">
                <option value="">Tất cả thông báo</option>
                <option value="false">Chưa đọc</option>
                <option value="true">Đã đọc</option>
              </select>
            </div>
          </div>

          {filteredNotifs.length === 0 ? (
            <EmptyState title="Không có thông báo nào" description="Gửi thông báo lịch thi hoặc nhắc nộp bài cho sinh viên." />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Người nhận</th>
                    <th>Nội dung thông báo</th>
                    <th>Loại</th>
                    <th>Trạng thái</th>
                    <th>Thời gian</th>
                    <th className="col-actions">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredNotifs.map((n) => (
                    <tr key={n.id}>
                      <td className="cell-primary">{lookups.userShort(n.userId)}</td>
                      <td>
                        <div className="cell-primary">{n.title}</div>
                        <div className="cell-secondary cell-clamp">{n.message}</div>
                      </td>
                      <td><StatusBadge value={n.type} /></td>
                      <td>{n.isRead ? <StatusBadge value="CLOSED" label="Đã đọc" /> : <StatusBadge value="PENDING" label="Chưa đọc" />}</td>
                      <td className="tabular">{formatDateTime(n.createdAt)}</td>
                      <td className="col-actions">
                        <div className="row-actions">
                          {!n.isRead ? (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={async () => {
                                try {
                                  await api.apiCall("exam", `/api/notifications/${n.id}/read`, { method: "PATCH" });
                                  showToast("Đã đánh dấu thông báo là đã đọc.", "success");
                                  await onRefresh();
                                } catch (err) {
                                  showToast(err.message, "error");
                                }
                              }}
                            >
                              Đã đọc
                            </button>
                          ) : null}
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon btn-sm"
                            aria-label="Xóa thông báo"
                            onClick={() =>
                              confirmAction({
                                title: "Xóa thông báo này?",
                                message: "Thông báo sẽ bị gỡ khỏi hộp thư của người nhận.",
                                confirmLabel: "Xóa thông báo",
                                onConfirm: async () => {
                                  await api.apiCall("exam", `/api/notifications/${n.id}`, { method: "DELETE" });
                                  showToast("Đã xóa thông báo.", "success");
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

      {notifDrawerOpen ? (
        <SendNotificationDrawer
          open
          users={users}
          api={api}
          onClose={() => setNotifDrawerOpen(false)}
          onSaved={onRefresh}
          showToast={showToast}
        />
      ) : null}
    </>
  );
}
