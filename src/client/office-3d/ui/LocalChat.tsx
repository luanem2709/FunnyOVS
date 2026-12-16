import { useEffect, useRef, useState } from "react";
import { useT } from "../i18n/index.js";
import { desktopApps, desktopIntent, validNoteName, type DesktopApp } from "../../../shared/desktop.js";
import { ApiError, runDesktop, localChat, type LocalTurn } from "../lib/api.js";
import "./localChat.css";

type Props = { ready: boolean; scanning: boolean; rescan: () => Promise<void> };

export function LocalChat({ ready, scanning, rescan }: Props) {
  const t = useT();
  const [turns, setTurns] = useState<LocalTurn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [action, setAction] = useState<DesktopApp | "save" | null>(null);
  const [note, setNote] = useState("");
  const [name, setName] = useState("");
  const [notice, setNotice] = useState("");
  const [running, setRunning] = useState(false);
  const [attachment, setAttachment] = useState<{ name: string; text: string }>();
  const picker = useRef<HTMLInputElement>(null);

  async function attach(file: File) {
    setNotice("");
    setAttachment(undefined);
    try {
      if (!/\.(txt|md)$/i.test(file.name) || file.size > 12000) throw new Error();
      const text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
      if (!text.trim() || text.includes("\0") || text.length > 2800) throw new Error();
      setAttachment({ name: file.name, text });
      input.current?.focus();
    } catch { setNotice(t("pc.fileError")); }
  }

  async function confirmAction() {
    if (!action || running) return;
    setRunning(true);
    try {
      if (action === "save") await runDesktop(action, name, note);
      else await runDesktop(action);
      setNotice(action === "save" ? t("pc.saved") + " " + name : t("pc.launched") + " " + t("pc." + action));
      setAction(null);
      setNote("");
    } catch (e) {
      setNotice(t(e instanceof ApiError && e.status === 409 ? "pc.exists" :
        e instanceof ApiError && e.status === 423 ? "pc.stopped" : "pc.error"));
    } finally { setRunning(false); }
  }

  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [turns, busy, failed]);

  async function send() {
    if (busy || action || !draft.trim()) return;
    setNotice("");
    const intent = !attachment && desktopIntent(draft);
    if (intent) {
      setAction(intent);
      setDraft("");
      return;
    }
    if (!ready) return;
    const content = attachment ? draft.trim() + "\n\n<document>\n" + attachment.text + "\n</document>" : draft.trim();
    const next: LocalTurn[] = [...turns, { role: "user", content }];
    const messages = next.slice(-7);
    while (messages.reduce((n, m) => n + m.content.length, 0) > 5000) messages.splice(0, 2);
    setTurns(next);
    setBusy(true);
    setFailed(false);
    setDraft("");
    try {
      const { text } = await localChat(messages);
      setAttachment(undefined);
      setTurns([...next.slice(-39), { role: "assistant", content: text }]);
    } catch {
      setTurns(turns);
      setDraft(draft);
      setFailed(true);
      void rescan();
    } finally {
      setBusy(false);
      input.current?.focus();
    }
  }

  return <section className="local-chat" aria-label={t("local.title")}>
    <div className="lc-head">
      <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
        <path fill="#ebeaff" d="M18 6Q19 21 32 22Q19 23 18 36Q16 23 4 22Q16 21 18 6"/>
        <path fill="#92fff0" d="M30 3Q31 10 37 11Q31 12 30 18Q29 12 23 11Q29 10 30 3"/>
      </svg>
      <div><strong>Qwen3 4B</strong><small className={ready ? "available" : ""}>● {t(ready ? "local.online" : "local.offline")}</small></div>
      <button disabled={busy || scanning} onClick={() => void rescan()}>{t(scanning ? "ai.refreshing" : "ai.refresh")}</button>
    </div>
    <div className="lc-tools" hidden={!!action}>
      <input type="file" hidden accept=".txt,.md" ref={picker} onChange={e => {
        const file = e.target.files?.[0];
        if (file) void attach(file);
        e.target.value = "";
      }} />
      <button disabled={busy} onClick={() => picker.current?.click()}>＋ {t("pc.attach")}</button>
      <select aria-label={t("pc.open")} disabled={busy} value="" onChange={e => {
        setAction(e.target.value as DesktopApp);
        setNotice("");
      }}>
        <option value="" disabled>{t("pc.open")}</option>
        {desktopApps.map(id => <option key={id} value={id}>{t("pc." + id)}</option>)}
      </select>
    </div>
    {action && <div className="lc-review">
      <strong>{action === "save" ? t("pc.review") : t("pc.confirmOpen") + " " + t("pc." + action) + "?"}</strong>
      {action === "save" && <>
        <input aria-label={t("pc.name")} value={name} onChange={e => setName(e.target.value)} disabled={running} />
        <small>{t(validNoteName(name) ? "pc.folder" : "pc.invalid")}</small>
        <textarea aria-label={t("pc.review")} value={note} maxLength={12000} onChange={e => setNote(e.target.value)} disabled={running} />
      </>}
      <div className="lc-tools">
        <button disabled={running} onClick={() => { setAction(null); setNotice(""); setNote(""); }}>{t("pc.cancel")}</button>
        <button className="primary" disabled={running || (action === "save" && (!validNoteName(name) || !note.trim()))}
          onClick={() => void confirmAction()}>{t(action === "save" ? "pc.create" : "pc.confirm")}</button>
      </div>
    </div>}
    {notice && <small role="status" className="lc-notice">{notice}</small>}
    <div role="log" className="lc-log" ref={log} hidden={!!action}>
      {!turns.length && <div className="lc-intro">
        <h2>{t("local.title")}</h2>
        <p>{t(ready ? "local.help" : "local.restart")}</p>
        {ready && ["plan", "mail", "brief"].map(key =>
          <button key={key} onClick={() => { setDraft(t("local." + key + "Prompt")); input.current?.focus(); }}>
            {t("local." + key)} <span aria-hidden="true">↗</span>
          </button>)}
      </div>}
      {turns.map((m, i) => <div key={i} className={"lc-turn " + m.role}>{m.content}
        {m.role === "assistant" && <button className="lc-save" disabled={busy} onClick={() => {
          setAction("save");
          setName("Qwen-" + Date.now() + ".txt");
          setNote(m.content);
          setNotice("");
        }}>{t("pc.save")}</button>}
      </div>)}
      {busy && <p>{t("local.busy")}</p>}
      {failed && <p role="alert">{t("local.error")}</p>}
    </div>
    <div className="lc-compose" hidden={!!action}>
      {attachment && <button className="lc-file" disabled={busy} onClick={() => setAttachment(undefined)}>{attachment.name} ×</button>}
      <textarea rows={3} maxLength={2000} ref={input} value={draft} readOnly={busy}
        placeholder={t("local.ask")} aria-label={t("local.ask")} onChange={e => setDraft(e.target.value)}
        onKeyDown={e => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            void send();
          }
        }} />
      <div>
        <button disabled={busy || !turns.length} onClick={() => { setTurns([]); setFailed(false); setAttachment(undefined); setNotice(""); setDraft(""); }}>{t("local.clear")}</button>
        <small>{draft.length}/2000</small>
        <button disabled={(!ready && (!!attachment || !desktopIntent(draft))) || !draft.trim() || busy} onClick={() => void send()}>{t("local.send")} ↑</button>
      </div>
    </div>
  </section>;
}
