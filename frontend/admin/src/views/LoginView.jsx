// Màn hình đăng nhập Cổng Quản Trị LTW3 (React)

import { useState } from "react";

export function LoginView({ config, onSaveConfig, onLoginLive, onLoginPreview }) {
  const [identifier, setIdentifier] = useState("admin");
  const [password, setPassword] = useState("password");
  const [authUrl, setAuthUrl] = useState(config.authUrl);
  const [learningUrl, setLearningUrl] = useState(config.learningUrl);
  const [examUrl, setExamUrl] = useState(config.examUrl);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const persistUrls = () => {
    onSaveConfig({ authUrl, learningUrl, examUrl });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    persistUrls();
    setError("");
    setSubmitting(true);
    try {
      await onLoginLive(identifier.trim(), password);
    } catch (err) {
      setError(err?.message || "Đăng nhập thất bại.");
      setSubmitting(false);
    }
  };

  const handlePreview = (role) => {
    persistUrls();
    onLoginPreview(role);
  };

  return (
    <div className="login-shell">
      <aside className="login-aside">
        <div>
          <div className="login-brand">
            <span className="brand-mark">LT</span>
            <div>
              <div className="brand-title">LTW3 Lớp học &amp; Thi trắc nghiệm</div>
              <div className="brand-subtitle">Cổng quản trị dành cho ADMIN &amp; TEACHER</div>
            </div>
          </div>

          <div className="login-copy">
            <h1>Quản lý lớp học, ngân hàng câu hỏi và kỳ thi trắc nghiệm tập trung.</h1>
            <p>
              Một không gian làm việc thống nhất kết nối trực tiếp 3 Spring Boot service với xác thực JWT
              và phân quyền tự động theo vai trò.
            </p>
            <div className="service-directory">
              <div className="service-dir-row">
                <strong>auth-user-service</strong>
                <span className="mono">{authUrl}</span>
              </div>
              <div className="service-dir-row">
                <strong>classroom-learning-service</strong>
                <span className="mono">{learningUrl}</span>
              </div>
              <div className="service-dir-row">
                <strong>exam-service</strong>
                <span className="mono">{examUrl}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="login-footer-note">
          Tài khoản mẫu seed data: <span className="mono">admin</span> hoặc <span className="mono">gv_an</span> · mật khẩu{" "}
          <span className="mono">password</span>
        </div>
      </aside>

      <main className="login-main">
        <div className="login-card">
          <div className="login-card-header">
            <h2>Đăng nhập Cổng Quản Trị</h2>
            <p>Sử dụng tài khoản Quản trị viên hoặc Giảng viên của hệ thống LTW3.</p>
          </div>

          {error ? (
            <div className="alert-banner is-error" role="alert">
              <span>{error}</span>
            </div>
          ) : null}

          <form className="form-stack" onSubmit={handleSubmit}>
            <div className="field">
              <label className="field-label" htmlFor="login-identifier">
                Tên đăng nhập hoặc Email <span className="req">*</span>
              </label>
              <input
                id="login-identifier"
                className="input"
                type="text"
                autoComplete="username"
                placeholder="admin hoặc gv_an"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="login-password">
                Mật khẩu <span className="req">*</span>
              </label>
              <input
                id="login-password"
                className="input"
                type="password"
                autoComplete="current-password"
                placeholder="Nhập mật khẩu"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
              {submitting ? "Đang xác thực..." : "Đăng nhập hệ thống"}
            </button>
          </form>

          <div className="login-divider">hoặc xem trước giao diện không cần bật backend</div>

          <div className="preview-actions">
            <button type="button" className="btn btn-secondary" onClick={() => handlePreview("ADMIN")}>
              Xem trước (ADMIN)
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => handlePreview("TEACHER")}>
              Xem trước (TEACHER)
            </button>
          </div>

          <details className="config-details">
            <summary>Cấu hình địa chỉ 3 Spring Boot service</summary>
            <div className="form-stack">
              <div className="field">
                <label className="field-label" htmlFor="cfg-auth">Auth Service URL</label>
                <input id="cfg-auth" className="input mono" type="url" value={authUrl} onChange={(e) => setAuthUrl(e.target.value)} />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="cfg-learning">Classroom Service URL</label>
                <input id="cfg-learning" className="input mono" type="url" value={learningUrl} onChange={(e) => setLearningUrl(e.target.value)} />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="cfg-exam">Exam Service URL</label>
                <input id="cfg-exam" className="input mono" type="url" value={examUrl} onChange={(e) => setExamUrl(e.target.value)} />
              </div>
            </div>
          </details>
        </div>
      </main>
    </div>
  );
}
