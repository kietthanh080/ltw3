// Màn hình đăng nhập Cổng Quản Trị LTW3 (Kết nối Backend thật + Chế độ Xem trước)

import { loginLive, loginPreview } from "../api.js";
import { store, saveConfig } from "../store.js";
import { escapeHtml } from "../ui.js";

export function renderLoginView(onAuthenticated) {
  const root = document.getElementById("app");
  root.innerHTML = `
    <div class="login-shell">
      <aside class="login-aside">
        <div>
          <div class="login-brand">
            <span class="brand-mark">LT</span>
            <div>
              <div class="brand-title">LTW3 Lớp học &amp; Thi trắc nghiệm</div>
              <div class="brand-subtitle">Cổng quản trị dành cho ADMIN &amp; TEACHER</div>
            </div>
          </div>

          <div class="login-copy">
            <h1>Quản lý lớp học, ngân hàng câu hỏi và kỳ thi trắc nghiệm tập trung.</h1>
            <p>
              Một không gian làm việc thống nhất kết nối trực tiếp 3 Spring Boot service với xác thực JWT
              và phân quyền tự động theo vai trò.
            </p>
            <div class="service-directory">
              <div class="service-dir-row">
                <strong>auth-user-service</strong>
                <span class="mono">${escapeHtml(store.config.authUrl)}</span>
              </div>
              <div class="service-dir-row">
                <strong>classroom-learning-service</strong>
                <span class="mono">${escapeHtml(store.config.learningUrl)}</span>
              </div>
              <div class="service-dir-row">
                <strong>exam-service</strong>
                <span class="mono">${escapeHtml(store.config.examUrl)}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="login-footer-note">
          Tài khoản mẫu seed data: <span class="mono">admin</span> hoặc <span class="mono">gv_an</span> · mật khẩu <span class="mono">password</span>
        </div>
      </aside>

      <main class="login-main">
        <div class="login-card">
          <div class="login-card-header">
            <h2>Đăng nhập Cổng Quản Trị</h2>
            <p>Sử dụng tài khoản Quản trị viên hoặc Giảng viên của hệ thống LTW3.</p>
          </div>

          <div id="login-error" class="alert-banner is-error" hidden role="alert"></div>

          <form id="login-form" class="form-stack">
            <div class="field">
              <label class="field-label" for="login-identifier">Tên đăng nhập hoặc Email <span class="req">*</span></label>
              <input
                id="login-identifier"
                name="identifier"
                class="input"
                type="text"
                autocomplete="username"
                placeholder="admin hoặc gv_an"
                value="admin"
                required
              />
            </div>

            <div class="field">
              <label class="field-label" for="login-password">Mật khẩu <span class="req">*</span></label>
              <input
                id="login-password"
                name="password"
                class="input"
                type="password"
                autocomplete="current-password"
                placeholder="Nhập mật khẩu"
                value="password"
                required
              />
            </div>

            <button id="login-submit" type="submit" class="btn btn-primary btn-block">
              Đăng nhập hệ thống
            </button>
          </form>

          <div class="login-divider">hoặc xem trước giao diện không cần bật backend</div>

          <div class="preview-actions">
            <button type="button" class="btn btn-secondary" data-preview-role="ADMIN">
              Xem trước (ADMIN)
            </button>
            <button type="button" class="btn btn-secondary" data-preview-role="TEACHER">
              Xem trước (TEACHER)
            </button>
          </div>

          <details class="config-details">
            <summary>Cấu hình địa chỉ 3 Spring Boot service</summary>
            <div class="form-stack">
              <div class="field">
                <label class="field-label" for="cfg-auth">Auth Service URL</label>
                <input id="cfg-auth" class="input mono" type="url" value="${escapeHtml(store.config.authUrl)}" />
              </div>
              <div class="field">
                <label class="field-label" for="cfg-learning">Classroom Service URL</label>
                <input id="cfg-learning" class="input mono" type="url" value="${escapeHtml(store.config.learningUrl)}" />
              </div>
              <div class="field">
                <label class="field-label" for="cfg-exam">Exam Service URL</label>
                <input id="cfg-exam" class="input mono" type="url" value="${escapeHtml(store.config.examUrl)}" />
              </div>
            </div>
          </details>
        </div>
      </main>
    </div>
  `;

  const errEl = document.getElementById("login-error");
  const form = document.getElementById("login-form");
  const submitBtn = document.getElementById("login-submit");

  const persistUrls = () => {
    saveConfig({
      authUrl: document.getElementById("cfg-auth")?.value,
      learningUrl: document.getElementById("cfg-learning")?.value,
      examUrl: document.getElementById("cfg-exam")?.value,
    });
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    persistUrls();
    errEl.hidden = true;
    const identifier = document.getElementById("login-identifier").value.trim();
    const password = document.getElementById("login-password").value;

    submitBtn.disabled = true;
    submitBtn.textContent = "Đang xác thực...";
    try {
      await loginLive(identifier, password);
      await onAuthenticated();
    } catch (err) {
      errEl.textContent = err?.message || "Đăng nhập thất bại.";
      errEl.hidden = false;
      submitBtn.disabled = false;
      submitBtn.textContent = "Đăng nhập hệ thống";
    }
  });

  root.querySelectorAll("[data-preview-role]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      persistUrls();
      loginPreview(btn.dataset.previewRole);
      await onAuthenticated();
    });
  });
}
