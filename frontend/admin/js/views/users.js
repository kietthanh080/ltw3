// Phân hệ 2: Quản trị tài khoản, vai trò & phiên đăng nhập (chỉ hiển thị với ADMIN — auth-user-service:8081)

import { apiCall } from "../api.js";
import { store, isAdmin, lookupUserName } from "../store.js";
import {
  closeDrawer,
  confirmAction,
  escapeHtml,
  formatDateTime,
  icon,
  openDrawer,
  renderEmptyState,
  showToast,
  statusBadge,
} from "../ui.js";

export function renderUsersView(container, ctx) {
  if (!isAdmin()) {
    container.innerHTML = `
      <div class="alert-banner is-warning">
        <span>Chức năng Quản trị Tài khoản &amp; Vai trò chỉ dành cho vai trò <strong>ADMIN</strong>.</span>
        <button type="button" class="btn btn-secondary btn-sm" data-back-overview>Về Tổng quan</button>
      </div>
    `;
    container.querySelector("[data-back-overview]")?.addEventListener("click", () => ctx.navigate("overview"));
    return;
  }

  const activeTab = store.tabs.users || "users";
  const { users, roles, refreshTokens } = store.data;

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Tài khoản &amp; Vai trò</h1>
        <p class="page-desc">Quản lý người dùng, phân quyền RBAC và thu hồi phiên đăng nhập trên <span class="mono">auth-user-service</span>.</p>
      </div>
      <div class="page-actions">
        ${
          activeTab === "users"
            ? `<button type="button" class="btn btn-primary" data-create-user>${icon("plus", "icon-sm")} Tạo tài khoản</button>`
            : activeTab === "roles"
            ? `<button type="button" class="btn btn-primary" data-create-role>${icon("plus", "icon-sm")} Thêm vai trò</button>`
            : ""
        }
      </div>
    </div>

    <div class="tab-bar" role="tablist">
      <button type="button" class="tab-btn" role="tab" aria-selected="${activeTab === "users"}" data-tab="users">
        Người dùng <span class="tab-count">${users.length}</span>
      </button>
      <button type="button" class="tab-btn" role="tab" aria-selected="${activeTab === "roles"}" data-tab="roles">
        Vai trò <span class="tab-count">${roles.length}</span>
      </button>
      <button type="button" class="tab-btn" role="tab" aria-selected="${activeTab === "tokens"}" data-tab="tokens">
        Phiên Refresh Token <span class="tab-count">${refreshTokens.length}</span>
      </button>
    </div>

    <div id="users-tab-panel"></div>
  `;

  container.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      store.tabs.users = btn.dataset.tab;
      ctx.render();
    });
  });

  container.querySelector("[data-create-user]")?.addEventListener("click", () => openUserDrawer(null, ctx));
  container.querySelector("[data-create-role]")?.addEventListener("click", () => openRoleDrawer(null, ctx));

  const panel = document.getElementById("users-tab-panel");
  if (activeTab === "users") renderUsersTable(panel, ctx);
  else if (activeTab === "roles") renderRolesTable(panel, ctx);
  else renderTokensTable(panel, ctx);
}

function renderUsersTable(panel, ctx) {
  const { users, roles } = store.data;
  const q = store.filters.search.trim().toLowerCase();
  const filtered = users.filter((u) => {
    if (store.filters.roleId && String(u.roleId) !== String(store.filters.roleId)) return false;
    if (store.filters.active && String(Boolean(u.isActive)) !== store.filters.active) return false;
    if (q) {
      const hay = `${u.username} ${u.email} ${u.fullName}`.toLowerCase();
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
            <input type="search" class="input search-input" data-search-input placeholder="Tìm theo tên, username hoặc email (phím /)" value="${escapeHtml(store.filters.search)}" />
          </div>
          <select class="select filter-select" data-filter-role aria-label="Lọc vai trò">
            <option value="">Tất cả vai trò</option>
            ${roles.map((r) => `<option value="${r.id}" ${String(store.filters.roleId) === String(r.id) ? "selected" : ""}>${escapeHtml(r.name)}</option>`).join("")}
          </select>
          <select class="select filter-select" data-filter-active aria-label="Lọc trạng thái hoạt động">
            <option value="">Mọi trạng thái</option>
            <option value="true" ${store.filters.active === "true" ? "selected" : ""}>Đang hoạt động</option>
            <option value="false" ${store.filters.active === "false" ? "selected" : ""}>Đã khóa</option>
          </select>
        </div>
        ${
          store.filters.search || store.filters.roleId || store.filters.active
            ? `<button type="button" class="btn btn-ghost btn-sm" data-clear-filters>Xóa bộ lọc</button>`
            : ""
        }
      </div>

      ${
        filtered.length === 0
          ? renderEmptyState({
              title: "Không tìm thấy người dùng phù hợp",
              description: "Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc vai trò.",
              actionHtml: `<button type="button" class="btn btn-secondary btn-sm" data-clear-filters>Đặt lại bộ lọc</button>`,
            })
          : `<div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th class="col-num" style="width: 60px">ID</th>
                    <th>Họ tên &amp; Username</th>
                    <th>Email</th>
                    <th>Vai trò</th>
                    <th>Trạng thái</th>
                    <th class="col-actions">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  ${filtered
                    .map(
                      (u) => `
                    <tr>
                      <td class="col-num mono">${u.id}</td>
                      <td>
                        <div class="cell-primary">${escapeHtml(u.fullName)}</div>
                        <div class="cell-secondary mono">@${escapeHtml(u.username)}</div>
                      </td>
                      <td>${escapeHtml(u.email)}</td>
                      <td>${statusBadge(u.roleName)}</td>
                      <td>${u.isActive ? statusBadge("APPROVED", "Hoạt động") : statusBadge("BLOCKED", "Đã khóa")}</td>
                      <td class="col-actions">
                        <div class="row-actions">
                          <button type="button" class="btn btn-ghost btn-sm" data-edit-user="${u.id}">Sửa</button>
                          <button type="button" class="btn btn-ghost btn-sm" data-toggle-active="${u.id}" ${u.id === store.session?.user?.id ? "disabled" : ""}>
                            ${u.isActive ? "Khóa" : "Mở khóa"}
                          </button>
                          <button type="button" class="btn btn-ghost btn-icon btn-sm" data-delete-user="${u.id}" aria-label="Xóa tài khoản ${escapeHtml(u.username)}" ${u.id === store.session?.user?.id ? "disabled" : ""}>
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
              <span>Hiển thị ${filtered.length} / ${users.length} tài khoản</span>
              <span>Nguồn: GET /api/users</span>
            </div>`
      }
    </section>
  `;

  panel.querySelector("[data-search-input]")?.addEventListener("input", (e) => {
    store.filters.search = e.target.value;
    renderUsersTable(panel, ctx);
    const inp = panel.querySelector("[data-search-input]");
    inp?.focus();
    inp?.setSelectionRange(inp.value.length, inp.value.length);
  });
  panel.querySelector("[data-filter-role]")?.addEventListener("change", (e) => {
    store.filters.roleId = e.target.value;
    renderUsersTable(panel, ctx);
  });
  panel.querySelector("[data-filter-active]")?.addEventListener("change", (e) => {
    store.filters.active = e.target.value;
    renderUsersTable(panel, ctx);
  });
  panel.querySelectorAll("[data-clear-filters]").forEach((b) =>
    b.addEventListener("click", () => {
      store.filters.search = "";
      store.filters.roleId = "";
      store.filters.active = "";
      renderUsersTable(panel, ctx);
    })
  );

  panel.querySelectorAll("[data-edit-user]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const user = users.find((u) => String(u.id) === btn.dataset.editUser);
      if (user) openUserDrawer(user, ctx);
    });
  });

  panel.querySelectorAll("[data-toggle-active]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const user = users.find((u) => String(u.id) === btn.dataset.toggleActive);
      if (!user) return;
      try {
        await apiCall("auth", `/api/users/${user.id}`, {
          method: "PUT",
          body: { isActive: !user.isActive },
        });
        showToast(user.isActive ? `Đã khóa tài khoản @${user.username}.` : `Đã mở khóa @${user.username}.`, "success");
        await ctx.refresh();
      } catch (err) {
        showToast(err.message, "error");
      }
    });
  });

  panel.querySelectorAll("[data-delete-user]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const user = users.find((u) => String(u.id) === btn.dataset.deleteUser);
      if (!user) return;
      confirmAction({
        title: `Xóa tài khoản @${user.username}?`,
        message: `Thao tác này sẽ xóa vĩnh viễn tài khoản "${user.fullName}" và toàn bộ refresh token liên quan trong auth_db.`,
        confirmLabel: "Xóa tài khoản",
        onConfirm: async () => {
          await apiCall("auth", `/api/users/${user.id}`, { method: "DELETE" });
          showToast(`Đã xóa tài khoản @${user.username}.`, "success");
          await ctx.refresh();
        },
      });
    });
  });
}

function openUserDrawer(existing, ctx) {
  const { roles } = store.data;
  const isEdit = Boolean(existing);

  openDrawer({
    title: isEdit ? `Chỉnh sửa @${existing.username}` : "Tạo tài khoản mới",
    subtitle: isEdit ? "Cập nhật thông tin hồ sơ, vai trò hoặc đặt mật khẩu mới" : "Tạo tài khoản ADMIN, TEACHER hoặc STUDENT",
    bodyHtml: `
      <form id="user-form" class="form-stack">
        <div class="form-grid-2">
          <div class="field">
            <label class="field-label">Username <span class="req">*</span></label>
            <input name="username" class="input mono" required minlength="3" value="${escapeHtml(existing?.username || "")}" ${isEdit ? "readonly" : ""} />
          </div>
          <div class="field">
            <label class="field-label">Vai trò <span class="req">*</span></label>
            <select name="roleId" class="select">
              ${roles.map((r) => `<option value="${r.id}" ${Number(existing?.roleId || 3) === r.id ? "selected" : ""}>${escapeHtml(r.name)}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="field">
          <label class="field-label">Họ và tên <span class="req">*</span></label>
          <input name="fullName" class="input" required value="${escapeHtml(existing?.fullName || "")}" placeholder="Nguyễn Văn A" />
        </div>
        <div class="field">
          <label class="field-label">Email <span class="req">*</span></label>
          <input name="email" class="input" type="email" required value="${escapeHtml(existing?.email || "")}" placeholder="user@ltw3.edu.vn" />
        </div>
        <div class="field">
          <label class="field-label">${isEdit ? "Mật khẩu mới (để trống nếu giữ nguyên)" : 'Mật khẩu <span class="req">*</span>'}</label>
          <input name="password" class="input" type="password" ${isEdit ? "" : "required minlength='6'"} placeholder="Tối thiểu 6 ký tự" />
        </div>
        <label class="checkbox-row">
          <input name="isActive" type="checkbox" ${existing ? (existing.isActive ? "checked" : "") : "checked"} />
          <span>Kích hoạt tài khoản ngay</span>
        </label>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-cancel-drawer>Hủy</button>
      <button type="submit" form="user-form" class="btn btn-primary">${isEdit ? "Lưu thay đổi" : "Tạo tài khoản"}</button>
    `,
    onMount: (root) => {
      root.querySelector("[data-cancel-drawer]")?.addEventListener("click", closeDrawer);
      root.querySelector("#user-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const payload = {
          username: String(fd.get("username") || "").trim(),
          fullName: String(fd.get("fullName") || "").trim(),
          email: String(fd.get("email") || "").trim(),
          roleId: Number(fd.get("roleId")),
          isActive: fd.get("isActive") === "on",
        };
        const pwd = String(fd.get("password") || "");
        if (pwd) payload.password = pwd;
        try {
          if (isEdit) {
            await apiCall("auth", `/api/users/${existing.id}`, { method: "PUT", body: payload });
            showToast("Đã cập nhật thông tin tài khoản.", "success");
          } else {
            await apiCall("auth", "/api/users", { method: "POST", body: payload });
            showToast("Đã tạo tài khoản mới.", "success");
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

function renderRolesTable(panel, ctx) {
  const { roles, users } = store.data;
  panel.innerHTML = `
    <section class="panel">
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th class="col-num" style="width: 72px">ID</th>
              <th>Tên vai trò</th>
              <th class="col-num">Số tài khoản</th>
              <th class="col-actions">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${roles
              .map((r) => {
                const count = users.filter((u) => u.roleId === r.id).length;
                const coreRole = ["ADMIN", "TEACHER", "STUDENT"].includes(r.name);
                return `
                  <tr>
                    <td class="col-num mono">${r.id}</td>
                    <td>${statusBadge(r.name)}</td>
                    <td class="col-num">${count}</td>
                    <td class="col-actions">
                      <div class="row-actions">
                        <button type="button" class="btn btn-ghost btn-sm" data-edit-role="${r.id}" ${coreRole ? "disabled" : ""}>Đổi tên</button>
                        <button type="button" class="btn btn-ghost btn-icon btn-sm" data-del-role="${r.id}" ${coreRole ? "disabled" : ""} aria-label="Xóa vai trò">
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
        <span>3 vai trò lõi (ADMIN, TEACHER, STUDENT) được bảo vệ khỏi sửa/xóa nhầm.</span>
        <span>Nguồn: /api/roles</span>
      </div>
    </section>
  `;

  panel.querySelectorAll("[data-edit-role]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const role = roles.find((r) => String(r.id) === btn.dataset.editRole);
      if (role) openRoleDrawer(role, ctx);
    });
  });

  panel.querySelectorAll("[data-del-role]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const role = roles.find((r) => String(r.id) === btn.dataset.delRole);
      if (!role) return;
      confirmAction({
        title: `Xóa vai trò ${role.name}?`,
        message: "Chỉ có thể xóa vai trò không còn người dùng nào sử dụng.",
        confirmLabel: "Xóa vai trò",
        onConfirm: async () => {
          await apiCall("auth", `/api/roles/${role.id}`, { method: "DELETE" });
          showToast(`Đã xóa vai trò ${role.name}.`, "success");
          await ctx.refresh();
        },
      });
    });
  });
}

function openRoleDrawer(existing, ctx) {
  const isEdit = Boolean(existing);
  openDrawer({
    title: isEdit ? `Đổi tên vai trò #${existing.id}` : "Thêm vai trò mới",
    subtitle: "Tên vai trò sẽ tự động chuẩn hóa thành chữ IN HOA",
    bodyHtml: `
      <form id="role-form" class="form-stack">
        <div class="field">
          <label class="field-label">Tên vai trò <span class="req">*</span></label>
          <input name="name" class="input mono" required value="${escapeHtml(existing?.name || "")}" placeholder="PROCTOR" />
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-cancel-drawer>Hủy</button>
      <button type="submit" form="role-form" class="btn btn-primary">${isEdit ? "Lưu thay đổi" : "Tạo vai trò"}</button>
    `,
    onMount: (root) => {
      root.querySelector("[data-cancel-drawer]")?.addEventListener("click", closeDrawer);
      root.querySelector("#role-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const name = new FormData(e.target).get("name");
        try {
          if (isEdit) {
            await apiCall("auth", `/api/roles/${existing.id}`, { method: "PUT", body: { name } });
          } else {
            await apiCall("auth", "/api/roles", { method: "POST", body: { name } });
          }
          showToast("Đã lưu vai trò.", "success");
          closeDrawer();
          await ctx.refresh();
        } catch (err) {
          showToast(err.message, "error");
        }
      });
    },
  });
}

function renderTokensTable(panel, ctx) {
  const { refreshTokens } = store.data;
  panel.innerHTML = `
    <section class="panel">
      ${
        refreshTokens.length === 0
          ? renderEmptyState({
              title: "Chưa có phiên Refresh Token nào",
              description: "Refresh token sẽ được ghi nhận khi người dùng đăng nhập hệ thống.",
            })
          : `<div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th class="col-num" style="width: 60px">ID</th>
                    <th>Người dùng</th>
                    <th>Token (rút gọn)</th>
                    <th>Hết hạn</th>
                    <th>Trạng thái</th>
                    <th class="col-actions">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  ${refreshTokens
                    .map(
                      (t) => `
                    <tr>
                      <td class="col-num mono">${t.id}</td>
                      <td class="cell-primary">${escapeHtml(lookupUserName(t.userId))}</td>
                      <td class="mono">${escapeHtml(String(t.token || "").slice(0, 26))}…</td>
                      <td class="tabular">${formatDateTime(t.expiryDate)}</td>
                      <td>${t.revoked ? statusBadge("BLOCKED", "Đã thu hồi") : statusBadge("APPROVED", "Còn hiệu lực")}</td>
                      <td class="col-actions">
                        <div class="row-actions">
                          <button type="button" class="btn btn-secondary btn-sm" data-revoke-token="${t.id}" ${t.revoked ? "disabled" : ""}>Thu hồi</button>
                          <button type="button" class="btn btn-ghost btn-icon btn-sm" data-del-token="${t.id}" aria-label="Xóa bản ghi token">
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

  panel.querySelectorAll("[data-revoke-token]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        await apiCall("auth", `/api/refresh-tokens/${btn.dataset.revokeToken}/revoke`, { method: "PATCH" });
        showToast("Đã thu hồi phiên đăng nhập.", "success");
        await ctx.refresh();
      } catch (err) {
        showToast(err.message, "error");
      }
    });
  });

  panel.querySelectorAll("[data-del-token]").forEach((btn) => {
    btn.addEventListener("click", () => {
      confirmAction({
        title: "Xóa bản ghi refresh token?",
        message: "Bản ghi sẽ bị xóa vĩnh viễn khỏi bảng refresh_tokens.",
        confirmLabel: "Xóa bản ghi",
        onConfirm: async () => {
          await apiCall("auth", `/api/refresh-tokens/${btn.dataset.delToken}`, { method: "DELETE" });
          showToast("Đã xóa refresh token.", "success");
          await ctx.refresh();
        },
      });
    });
  });
}
