// Các thành phần UI dùng chung chuẩn Impeccable (Operate Mode)

import { useEffect, useState } from "react";
import { STATUS_MAP } from "../lib/formatters.js";
import { Icon } from "./Icons.jsx";

export function StatusBadge({ value, label = null }) {
  const entry = STATUS_MAP[value] || { cls: "badge-neutral", label: value || "—" };
  return <span className={`badge ${entry.cls}`}>{label || entry.label}</span>;
}

export function ProgressBar({ percent, semantic = false }) {
  const num = Math.max(0, Math.min(100, Number(percent || 0)));
  const fillClass = semantic ? (num >= 80 ? "is-high" : num >= 50 ? "is-mid" : "is-low") : "";
  return (
    <div className="progress-wrap">
      <div className="progress-track">
        <div className={`progress-fill ${fillClass}`} style={{ width: `${num}%` }} />
      </div>
      <span className="progress-label">{num.toFixed(0)}%</span>
    </div>
  );
}

export function TableSkeleton({ cols = 6, rows = 6 }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <tbody>
          {Array.from({ length: rows }, (_, r) => (
            <tr key={r}>
              {Array.from({ length: cols }, (_, c) => (
                <td key={c}>
                  <div className="skeleton-line" style={{ width: c === 0 ? "70%" : "55%" }} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function EmptyState({ title, description, action = null }) {
  return (
    <div className="empty-state">
      <h3>{title}</h3>
      <p>{description}</p>
      {action ? <div style={{ marginTop: 8 }}>{action}</div> : null}
    </div>
  );
}

export function CodePill({ code, onCopy = null }) {
  return (
    <span className="code-pill">
      {code}
      {onCopy ? (
        <button
          type="button"
          className="code-copy-btn"
          onClick={() => onCopy(code)}
          title="Sao chép mã"
          aria-label={`Sao chép mã ${code}`}
        >
          <Icon name="copy" size="sm" />
        </button>
      ) : null}
    </span>
  );
}

export function Drawer({ open, title, subtitle = "", onClose, footer = null, children }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="drawer-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="drawer-panel" role="dialog" aria-modal="true" aria-label={title}>
        <div className="drawer-header">
          <div>
            <h3>{title}</h3>
            {subtitle ? <p>{subtitle}</p> : null}
          </div>
          <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={onClose} aria-label="Đóng bảng chi tiết">
            <Icon name="close" />
          </button>
        </div>
        <div className="drawer-body">{children}</div>
        {footer ? <div className="drawer-footer">{footer}</div> : null}
      </div>
    </div>
  );
}

export function ConfirmModal({ modal, onClose }) {
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!modal) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modal, busy, onClose]);

  if (!modal) return null;

  const handleConfirm = async () => {
    setBusy(true);
    try {
      await modal.onConfirm();
      onClose();
    } catch {
      // Lỗi đã được hiển thị qua Toast trong handler
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div className="modal-dialog" role="alertdialog" aria-modal="true" aria-label={modal.title}>
        <div className="modal-body">
          <h3>{modal.title}</h3>
          <p>{modal.message}</p>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={busy}>
            Hủy
          </button>
          <button
            type="button"
            className={`btn ${modal.danger === false ? "btn-primary" : "btn-danger"}`}
            onClick={handleConfirm}
            disabled={busy}
          >
            {busy ? "Đang xử lý..." : modal.confirmLabel || "Xóa dữ liệu"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ToastStack({ toasts }) {
  return (
    <div className="toast-stack" aria-live="polite" aria-atomic="true">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`toast ${t.variant === "error" ? "is-error" : t.variant === "success" ? "is-success" : ""}`}
        >
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}
