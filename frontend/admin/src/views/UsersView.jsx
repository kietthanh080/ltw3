// Phân hệ 2: Tài khoản, Vai trò & Phiên Refresh Token (chỉ dành cho ADMIN)

import { useState } from "react";
import { Icon } from "../components/Icons.jsx";
import { Drawer, EmptyState, StatusBadge } from "../components/Primitives.jsx";
import { formatDateTime } from "../lib/formatters.js";

function UserFormDrawer({ open, existing, roles, api, onClose, onSaved, showToast }) {
  const isEdit = Boolean(existing);
  const [username, setUsername] = useState(existing?.username || "");
  const [fullName, setFullName] = useState(existing?.fullName || "");
  const [email, setEmail] = useState(existing?.email || "");
  const [roleId, setRoleId] = useState(String(existing?.roleId || 3));
  const [password, setPassword] = useState("");
  const [isActive, setIsActive] = useState(existing ? Boolean(existing.isActive) : true);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      username: username.trim(),
      fullName: fullName.trim(),
      email: email.trim(),
      roleId: Number(roleId),
      isActive,
      ...(password ? { password } : {}),
    };
    try {
      if (isEdit) {
        await api.apiCall("auth", `/api/users/${existing.id}`, { method: "PUT", body: payload });
        showToast("Đã cập nhật thông tin tài khoản.", "success");
      } else {
        await api.apiCall("auth", "/api/users", { method: "POST", body: payload });
        showToast("Đã tạo tài khoản mới.", "success");
      }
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
      title={isEdit ? `Chỉnh sửa @${existing.username}` : "Tạo tài khoản mới"}
      subtitle={isEdit ? "Cập nhật thông tin hồ sơ, vai trò hoặc đặt mật khẩu mới" : "Tạo tài khoản ADMIN, TEACHER hoặc STUDENT"}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Hủy</button>
          <button type="submit" form="user-form" className="btn btn-primary" disabled={saving}>
            {saving ? "Đang lưu..." : isEdit ? "Lưu thay đổi" : "Tạo tài khoản"}
          </button>
        </>
      }
    >
      <form id="user-form" className="form-stack" onSubmit={handleSubmit}>
        <div className="form-grid-2">
          <div className="field">
            <label className="field-label">Username <span className="req">*</span></label>
            <input className="input mono" required minLength={3} value={username} onChange={(e) => setUsername(e.target.value)} readOnly={isEdit} />
          </div>
          <div className="field">
            <label className="field-label">Vai trò <span className="req">*</span></label>
            <select className="select" value={roleId} onChange={(e) => setRoleId(e.target.value)}>
              {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </div>
        </div>
        <div className="field">
          <label className="field-label">Họ và tên <span className="req">*</span></label>
          <input className="input" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Nguyễn Văn A" />
        </div>
        <div className="field">
          <label className="field-label">Email <span className="req">*</span></label>
          <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="user@ltw3.edu.vn" />
        </div>
        <div className="field">
          <label className="field-label">
            {isEdit ? "Mật khẩu mới (để trống nếu giữ nguyên)" : <>Mật khẩu <span className="req">*</span></>}
          </label>
          <input className="input" type="password" required={!isEdit} minLength={isEdit ? undefined : 6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Tối thiểu 6 ký tự" />
        </div>
        <label className="checkbox-row">
          <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
          <span>Kích hoạt tài khoản ngay</span>
        </label>
      </form>
    </Drawer>
  );
}

function RoleFormDrawer({ open, existing, api, onClose, onSaved, showToast }) {
  const isEdit = Boolean(existing);
  const [name, setName] = useState(existing?.name || "");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (isEdit) await api.apiCall("auth", `/api/roles/${existing.id}`, { method: "PUT", body: { name } });
      else await api.apiCall("auth", "/api/roles", { method: "POST", body: { name } });
      showToast("Đã lưu vai trò.", "success");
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
      title={isEdit ? `Đổi tên vai trò #${existing.id}` : "Thêm vai trò mới"}
      subtitle="Tên vai trò sẽ tự động chuẩn hóa thành chữ IN HOA"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Hủy</button>
          <button type="submit" form="role-form" className="btn btn-primary" disabled={saving}>
            {saving ? "Đang lưu..." : isEdit ? "Lưu thay đổi" : "Tạo vai trò"}
          </button>
        </>
      }
    >
      <form id="role-form" className="form-stack" onSubmit={handleSubmit}>
        <div className="field">
          <label className="field-label">Tên vai trò <span className="req">*</span></label>
          <input className="input mono" required value={name} onChange={(e) => setName(e.target.value)} placeholder="PROCTOR" />
        </div>
      </form>
    </Drawer>
  );
}

export function UsersView({ data, session, lookups, api, activeTab, onChangeTab, onRefresh, onNavigate, confirmAction, showToast }) {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [activeFilter, setActiveFilter] = useState("");
  const [userDrawer, setUserDrawer] = useState(null); // null | { mode: 'create' | 'edit', item? }
  const [roleDrawer, setRoleDrawer] = useState(null);

  if (session.user?.roleName !== "ADMIN") {
    return (
      <div className="alert-banner is-warning">
        <span>Chức năng Quản trị Tài khoản &amp; Vai trò chỉ dành cho vai trò <strong>ADMIN</strong>.</span>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate("overview")}>Về Tổng quan</button>
      </div>
    );
  }

  const { users, roles, refreshTokens } = data;
  const tab = activeTab || "users";
  const q = search.trim().toLowerCase();
  const filteredUsers = users.filter((u) => {
    if (roleFilter && String(u.roleId) !== roleFilter) return false;
    if (activeFilter && String(Boolean(u.isActive)) !== activeFilter) return false;
    if (q && !`${u.username} ${u.email} ${u.fullName}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const handleToggleActive = async (u) => {
    try {
      await api.apiCall("auth", `/api/users/${u.id}`, { method: "PUT", body: { isActive: !u.isActive } });
      showToast(u.isActive ? `Đã khóa tài khoản @${u.username}.` : `Đã mở khóa @${u.username}.`, "success");
      await onRefresh();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Tài khoản &amp; Vai trò</h1>
          <p className="page-desc">
            Quản lý người dùng, phân quyền RBAC và thu hồi phiên đăng nhập trên <span className="mono">auth-user-service</span>.
          </p>
        </div>
        <div className="page-actions">
          {tab === "users" ? (
            <button type="button" className="btn btn-primary" onClick={() => setUserDrawer({ mode: "create" })}>
              <Icon name="plus" size="sm" /> Tạo tài khoản
            </button>
          ) : tab === "roles" ? (
            <button type="button" className="btn btn-primary" onClick={() => setRoleDrawer({ mode: "create" })}>
              <Icon name="plus" size="sm" /> Thêm vai trò
            </button>
          ) : null}
        </div>
      </div>

      <div className="tab-bar" role="tablist">
        <button type="button" className="tab-btn" role="tab" aria-selected={tab === "users"} onClick={() => onChangeTab("users")}>
          Người dùng <span className="tab-count">{users.length}</span>
        </button>
        <button type="button" className="tab-btn" role="tab" aria-selected={tab === "roles"} onClick={() => onChangeTab("roles")}>
          Vai trò <span className="tab-count">{roles.length}</span>
        </button>
        <button type="button" className="tab-btn" role="tab" aria-selected={tab === "tokens"} onClick={() => onChangeTab("tokens")}>
          Phiên Refresh Token <span className="tab-count">{refreshTokens.length}</span>
        </button>
      </div>

      {tab === "users" ? (
        <section className="panel">
          <div className="table-toolbar">
            <div className="toolbar-filters">
              <div className="search-box">
                <Icon name="search" size="sm" />
                <input
                  type="search"
                  className="input search-input"
                  data-search-input
                  placeholder="Tìm theo tên, username hoặc email (phím /)"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <select className="select filter-select" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} aria-label="Lọc vai trò">
                <option value="">Tất cả vai trò</option>
                {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
              <select className="select filter-select" value={activeFilter} onChange={(e) => setActiveFilter(e.target.value)} aria-label="Lọc trạng thái">
                <option value="">Mọi trạng thái</option>
                <option value="true">Đang hoạt động</option>
                <option value="false">Đã khóa</option>
              </select>
            </div>
            {search || roleFilter || activeFilter ? (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setSearch(""); setRoleFilter(""); setActiveFilter(""); }}>
                Xóa bộ lọc
              </button>
            ) : null}
          </div>

          {filteredUsers.length === 0 ? (
            <EmptyState
              title="Không tìm thấy người dùng phù hợp"
              description="Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc vai trò."
              action={
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setSearch(""); setRoleFilter(""); setActiveFilter(""); }}>
                  Đặt lại bộ lọc
                </button>
              }
            />
          ) : (
            <>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th className="col-num" style={{ width: 60 }}>ID</th>
                      <th>Họ tên &amp; Username</th>
                      <th>Email</th>
                      <th>Vai trò</th>
                      <th>Trạng thái</th>
                      <th className="col-actions">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((u) => {
                      const isSelf = u.id === session.user?.id;
                      return (
                        <tr key={u.id}>
                          <td className="col-num mono">{u.id}</td>
                          <td>
                            <div className="cell-primary">{u.fullName}</div>
                            <div className="cell-secondary mono">@{u.username}</div>
                          </td>
                          <td>{u.email}</td>
                          <td><StatusBadge value={u.roleName} /></td>
                          <td>{u.isActive ? <StatusBadge value="APPROVED" label="Hoạt động" /> : <StatusBadge value="BLOCKED" label="Đã khóa" />}</td>
                          <td className="col-actions">
                            <div className="row-actions">
                              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setUserDrawer({ mode: "edit", item: u })}>Sửa</button>
                              <button type="button" className="btn btn-ghost btn-sm" disabled={isSelf} onClick={() => handleToggleActive(u)}>
                                {u.isActive ? "Khóa" : "Mở khóa"}
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-icon btn-sm"
                                disabled={isSelf}
                                aria-label={`Xóa tài khoản ${u.username}`}
                                onClick={() =>
                                  confirmAction({
                                    title: `Xóa tài khoản @${u.username}?`,
                                    message: `Thao tác này sẽ xóa vĩnh viễn tài khoản "${u.fullName}" và toàn bộ refresh token liên quan trong auth_db.`,
                                    confirmLabel: "Xóa tài khoản",
                                    onConfirm: async () => {
                                      await api.apiCall("auth", `/api/users/${u.id}`, { method: "DELETE" });
                                      showToast(`Đã xóa tài khoản @${u.username}.`, "success");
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
                <span>Hiển thị {filteredUsers.length} / {users.length} tài khoản</span>
                <span>Nguồn: GET /api/users</span>
              </div>
            </>
          )}
        </section>
      ) : null}

      {tab === "roles" ? (
        <section className="panel">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th className="col-num" style={{ width: 72 }}>ID</th>
                  <th>Tên vai trò</th>
                  <th className="col-num">Số tài khoản</th>
                  <th className="col-actions">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {roles.map((r) => {
                  const count = users.filter((u) => u.roleId === r.id).length;
                  const coreRole = ["ADMIN", "TEACHER", "STUDENT"].includes(r.name);
                  return (
                    <tr key={r.id}>
                      <td className="col-num mono">{r.id}</td>
                      <td><StatusBadge value={r.name} /></td>
                      <td className="col-num">{count}</td>
                      <td className="col-actions">
                        <div className="row-actions">
                          <button type="button" className="btn btn-ghost btn-sm" disabled={coreRole} onClick={() => setRoleDrawer({ mode: "edit", item: r })}>
                            Đổi tên
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon btn-sm"
                            disabled={coreRole}
                            aria-label="Xóa vai trò"
                            onClick={() =>
                              confirmAction({
                                title: `Xóa vai trò ${r.name}?`,
                                message: "Chỉ có thể xóa vai trò không còn người dùng nào sử dụng.",
                                confirmLabel: "Xóa vai trò",
                                onConfirm: async () => {
                                  await api.apiCall("auth", `/api/roles/${r.id}`, { method: "DELETE" });
                                  showToast(`Đã xóa vai trò ${r.name}.`, "success");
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
            <span>3 vai trò lõi (ADMIN, TEACHER, STUDENT) được bảo vệ khỏi sửa/xóa nhầm.</span>
            <span>Nguồn: /api/roles</span>
          </div>
        </section>
      ) : null}

      {tab === "tokens" ? (
        <section className="panel">
          {refreshTokens.length === 0 ? (
            <EmptyState
              title="Chưa có phiên Refresh Token nào"
              description="Refresh token sẽ được ghi nhận khi người dùng đăng nhập hệ thống."
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="col-num" style={{ width: 60 }}>ID</th>
                    <th>Người dùng</th>
                    <th>Token (rút gọn)</th>
                    <th>Hết hạn</th>
                    <th>Trạng thái</th>
                    <th className="col-actions">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {refreshTokens.map((t) => (
                    <tr key={t.id}>
                      <td className="col-num mono">{t.id}</td>
                      <td className="cell-primary">{lookups.userName(t.userId)}</td>
                      <td className="mono">{String(t.token || "").slice(0, 26)}…</td>
                      <td className="tabular">{formatDateTime(t.expiryDate)}</td>
                      <td>{t.revoked ? <StatusBadge value="BLOCKED" label="Đã thu hồi" /> : <StatusBadge value="APPROVED" label="Còn hiệu lực" />}</td>
                      <td className="col-actions">
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={t.revoked}
                            onClick={async () => {
                              try {
                                await api.apiCall("auth", `/api/refresh-tokens/${t.id}/revoke`, { method: "PATCH" });
                                showToast("Đã thu hồi phiên đăng nhập.", "success");
                                await onRefresh();
                              } catch (err) {
                                showToast(err.message, "error");
                              }
                            }}
                          >
                            Thu hồi
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon btn-sm"
                            aria-label="Xóa bản ghi token"
                            onClick={() =>
                              confirmAction({
                                title: "Xóa bản ghi refresh token?",
                                message: "Bản ghi sẽ bị xóa vĩnh viễn khỏi bảng refresh_tokens.",
                                confirmLabel: "Xóa bản ghi",
                                onConfirm: async () => {
                                  await api.apiCall("auth", `/api/refresh-tokens/${t.id}`, { method: "DELETE" });
                                  showToast("Đã xóa refresh token.", "success");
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

      {userDrawer ? (
        <UserFormDrawer
          key={userDrawer.item?.id || "new-user"}
          open
          existing={userDrawer.item || null}
          roles={roles}
          api={api}
          onClose={() => setUserDrawer(null)}
          onSaved={onRefresh}
          showToast={showToast}
        />
      ) : null}

      {roleDrawer ? (
        <RoleFormDrawer
          key={roleDrawer.item?.id || "new-role"}
          open
          existing={roleDrawer.item || null}
          api={api}
          onClose={() => setRoleDrawer(null)}
          onSaved={onRefresh}
          showToast={showToast}
        />
      ) : null}
    </>
  );
}
