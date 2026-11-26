"use client";

import { useState, useSyncExternalStore } from "react";
import { adminToken, ApiError, remote } from "@/lib/remote";
import { REMOTE, refresh } from "@/lib/store";

// 讓「登入狀態」可以被畫面訂閱
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function logout() {
  adminToken.clear();
  notify();
  void refresh();
}

/** 後端模式才需要登入；示範模式直接放行。 */
export function AdminGate({ children }: { children: React.ReactNode }) {
  const authed = useSyncExternalStore(subscribe, () => !!adminToken.get(), () => !REMOTE);
  if (!REMOTE || authed) return <>{children}</>;
  return <LoginForm />;
}

function LoginForm() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await remote.login(username.trim(), password);
      notify();
      await refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "連線失敗，請稍後再試");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="editor login" onSubmit={submit}>
      <header className="admin-head">
        <h1>老闆登入</h1>
        <p className="muted">登入後才能看報名名單和改課程。</p>
      </header>
      <div className="field">
        <label htmlFor="username">帳號</label>
        <input id="username" className="input" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required />
      </div>
      <div className="field">
        <label htmlFor="password">密碼</label>
        <input id="password" className="input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required aria-describedby={error ? "login-err" : undefined} />
      </div>
      {error && (
        <p id="login-err" className="error" role="alert">
          {error}
        </p>
      )}
      <div>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "登入中…" : "登入"}
        </button>
      </div>
    </form>
  );
}
