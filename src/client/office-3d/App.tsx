import { Component, lazy, Suspense, useEffect, useMemo, type KeyboardEvent, type ReactNode } from "react";
import { desktop } from "./lib/desktop.js";
import { OfficeFallback } from "./fallback/OfficeFallback.js";
import { useT } from "./i18n/index.js";
import { forceFallback, isWebGLAvailable } from "./lib/webgl.js";
import { useReducedMotion } from "./lib/motion.js";
import { useDesktopAlerts } from "./realtime/useDesktopAlerts.js";
import { useOfficeSocket } from "./realtime/useOfficeSocket.js";
import { useOfficeStore } from "./store/officeStore.js";
import { useSettings } from "./store/settings.js";
import { usePerf } from "./store/perf.js";
import { TABS, tabAfterKey, useUi } from "./store/ui.js";
import { Header } from "./ui/Header.js";
import { Onboarding, SettingsDialog } from "./ui/Modals.js";
import { AiPanel } from "./ui/AiPanel.js";
import { ErrorBoundary } from "./ui/ErrorBoundary.js";
import { CrmPanel } from "./ui/CrmPanel.js";
import { OrgPanel } from "./ui/OrgPanel.js";
import { ApprovalDock, ConnectionBanner, EntityPanel, FlowAnnouncer, LogViewer, OverviewTab, RoomNav } from "./ui/panels.js";

// Cảnh 3D tải lười: máy không có WebGL không phải tải three.js/R3F.
const OfficeScene = lazy(() => import("./renderer/OfficeScene.js"));

/** Bắt lỗi dựng 3D (shader, hết bộ nhớ GPU...) và chuyển sang bảng dự phòng thay vì trắng màn hình. */
class SceneBoundary extends Component<{ fallback: (msg: string) => ReactNode; children: ReactNode }, { error: string | null }> {
  state = { error: null as string | null };
  static getDerivedStateFromError(e: unknown): { error: string } {
    return { error: e instanceof Error ? e.message : String(e) };
  }
  render(): ReactNode {
    return this.state.error ? this.props.fallback(this.state.error) : this.props.children;
  }
}

export function App() {
  const t = useT();
  const { reconnect } = useOfficeSocket();
  useDesktopAlerts();
  const webglLost = useOfficeStore((s) => s.webglLost);
  const offline = useOfficeStore((s) => s.connection !== "open");
  const onboarded = useSettings((s) => s.onboarded);
  const native = !!desktop();
  const city = useUi(u => u.city);
  const forced = useMemo(() => forceFallback(), []);
  const webgl = useMemo(() => !forced && isWebGLAvailable(), [forced]);
  const tab = useUi((u) => u.tab);
  const setTab = useUi((u) => u.setTab);
  useEffect(() => {
    if (!desktop() && new URLSearchParams(window.location.search).get("tab") === "ai") setTab("ai");
  }, [setTab]);
  const settingsOpen = useUi((u) => u.settingsOpen);
  const openSettings = useUi((u) => u.openSettings);
  const closeSettings = useUi((u) => u.closeSettings);
  const dockOpen = useUi((s) => s.dockOpen);
  const toggleDock = useUi((s) => s.toggleDock);

  const lang = useSettings((s) => s.lang);
  // Trang phải khai báo đúng ngôn ngữ đang hiển thị (trình đọc màn hình chọn giọng đọc theo `lang`).
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // Giảm chuyển động: CSS tắt mọi hoạt ảnh/chuyển tiếp qua thuộc tính này; cảnh 3D đọc cùng quyết định (xem OfficeScene).
  const reduced = useReducedMotion();
  useEffect(() => {
    document.documentElement.dataset.motion = reduced ? "reduced" : "full";
  }, [reduced]);

  /** Mẫu ARIA tablist: ←/→ chuyển tab (vòng), Home/End về đầu/cuối; chỉ tab đang chọn nằm trong thứ tự Tab. */
  const onTabKeys = (e: KeyboardEvent<HTMLDivElement>): void => {
    const next = tabAfterKey(tab, e.key);
    if (!next) return;
    e.preventDefault();
    setTab(next);
    requestAnimationFrame(() => document.getElementById(`tab-${next}`)?.focus());
  };

  const fallbackReason = forced
    ? t("fallback.forced")
    : !webgl
      ? t("fallback.noWebgl")
      : webglLost
        ? t("fallback.lost")
        : null;

  return (
    <div className={`shell${native ? " native" : ""}${offline ? " offline" : ""}`}>
      <Header onOpenSettings={() => openSettings()} />
      <ConnectionBanner onReconnect={reconnect} />
      <PerfNotice />
      {/* Yêu cầu duyệt là việc gấp và chặn tiến độ: đứng ngay sau thanh đầu trong thứ tự Tab (vị trí hiển thị do CSS quyết định) */}
      <ApprovalDock />
      <FlowAnnouncer />

      <main className="stage" aria-label={t("scene.aria")}>
        {fallbackReason ? (
          <OfficeFallback reason={fallbackReason} />
        ) : (
          <SceneBoundary fallback={(msg) => <OfficeFallback reason={t("scene.error", { msg })} />}>
            <Suspense fallback={<div className="loading">{t("scene.loading")}</div>}>
              <OfficeScene />
            </Suspense>
          </SceneBoundary>
        )}
      </main>

      {native && !dockOpen && <nav className="city-rail" aria-label={t("app.title")}>
        {TABS.map((id, index) => <button key={id} onClick={() => setTab(id)}>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" stroke="currentColor" fill="none" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
            <path d={[
              "M3 20v-2a5 5 0 0110 0v2M12 7a4 4 0 11-8 0 4 4 0 018 0M16 4a3 3 0 010 6M17 14a5 5 0 014 5",
              "M10 3Q10 12 2 13Q10 14 10 22Q11 14 19 13Q11 12 10 3ZM19 2v6M16 5h6",
              "M4 5h16v14H4zM4 10h16M9 10v9",
              "M4 7a9 9 0 11-1 8M4 3v5h5M12 7v6l4 2",
              "M3 3h7v10H3zM14 3h7v6h-7zM3 17h7v4H3zM14 13h7v8h-7z",
            ][index]} />
          </svg>
          {t("tab." + id)}
        </button>)}
      </nav>}
      <aside className={`dock left${dockOpen ? "" : " closed"}`} aria-label={t("tab.org")}>
        <button className="dock-toggle" onClick={toggleDock} aria-expanded={dockOpen} aria-label={dockOpen ? t("common.close") : t("tab.org")}>
          {dockOpen ? "‹" : native ? "✦  " + t("tab." + tab) : "›"}
        </button>
        {(dockOpen || native) && (
          <div className="card dockcard" hidden={!dockOpen}>
            <div className="tabs" role="tablist" aria-label={t("tab.list")} onKeyDown={onTabKeys}>
              {TABS.map((id) => (
                <button
                  key={id}
                  id={`tab-${id}`}
                  role="tab"
                  aria-selected={tab === id}
                  aria-controls="tabpanel"
                  tabIndex={tab === id ? 0 : -1}
                  className={tab === id ? "on" : ""}
                  onClick={() => setTab(id)}
                >
                  {t(`tab.${id}`)}
                </button>
              ))}
            </div>
            <div className="tabbody" role="tabpanel" id="tabpanel" aria-labelledby={`tab-${tab}`}>
              <ErrorBoundary inline resetKey={tab}>
                {tab === "org" ? <OrgPanel /> : tab === "ai" ? <AiPanel /> : tab === "crm" ? <CrmPanel /> : tab === "log" ? <LogViewer /> : <OverviewTab />}
              </ErrorBoundary>
            </div>
          </div>
        )}
      </aside>

      <div className="dock right">
        <EntityPanel />
      </div>

      <RoomNav />
      {native && city && !fallbackReason && <div className="city-guide">{t("camera.guide")}</div>}
      <div className="hint">{t("scene.hint")}</div>
      {native ? !fallbackReason && <div className="camera-tools">
        {(["city", "campus", "studio", "top"] as const).map(mode =>
          <button key={mode} className={mode === "city" && city ? "active" : ""} onClick={() => {
            useOfficeStore.getState().select(null);
            window.dispatchEvent(new CustomEvent("office-camera", { detail: mode }));
          }}>{t("camera." + mode)}</button>)}
      </div> : <a className="legacy-link" href="/">{t("app.classic")}</a>}

      {!onboarded && <Onboarding />}
      {settingsOpen && <SettingsDialog onClose={closeSettings} />}
    </div>
  );
}

/** Báo người dùng khi app tự hạ chất lượng đồ hoạ (kèm cách đổi lại trong Cài đặt). */
function PerfNotice() {
  const t = useT();
  const open = usePerf((p) => p.noticeOpen);
  const dismiss = usePerf((p) => p.dismissNotice);
  const openSettings = useUi((u) => u.openSettings);
  if (!open) return null;
  return (
    <div className="perfnotice" role="status">
      <span>{t("perf.lowered")}</span>
      <button onClick={() => openSettings()}>{t("perf.change")}</button>
      <button className="icon" aria-label={t("common.close")} onClick={dismiss}>
        ✕
      </button>
    </div>
  );
}
