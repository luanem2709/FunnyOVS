import { useRef, useState } from "react";
import { useT } from "../i18n/index.js";
import { onCtrlEnter } from "./a11y.js";
import { acceptedFiles, teamLimit, type Attachment, type TeamMode } from "./assignment.js";
import { WorkspaceIcon as Icon } from "./WorkspaceIcon.js";

interface ComposerProps {
  mode: TeamMode;
  prompt: string;
  file?: Attachment;
  length: number;
  busy: boolean;
  reading: boolean;
  active: boolean;
  emergency: boolean;
  blocked: boolean;
  setPrompt: (prompt: string) => void;
  onFiles: (files: FileList) => void;
  remove: () => void;
  submit: () => void;
}

export function TeamComposer(props: ComposerProps) {
  const t = useT();
  const { mode, prompt, file, length, busy, reading, active, emergency, blocked } = props;
  const input = useRef<HTMLInputElement>(null);
  const editor = useRef<HTMLTextAreaElement>(null);
  const [drag, setDrag] = useState(false);
  const over = length > teamLimit;
  const submit = () => { if (!blocked) props.submit(); };

  return (
    <>
      <div className={`work-composer${drag ? " dragging" : ""}${over ? " over" : ""}`}
        onDragOver={e => {
          if (!e.dataTransfer.types.includes("Files")) return;
          e.preventDefault();
          if (!busy && !reading) setDrag(true);
        }}
        onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDrag(false); }}
        onDrop={e => {
          if (!e.dataTransfer.types.includes("Files")) return;
          e.preventDefault();
          setDrag(false);
          if (!busy && !reading) props.onFiles(e.dataTransfer.files);
        }}>
        {drag && <div className="work-drop"><Icon name="clip" />{t("team.drop")}</div>}
        <textarea className="assign" ref={editor} rows={3} value={prompt} disabled={busy}
          onChange={e => props.setPrompt(e.target.value)}
          placeholder={t(`team.example.${mode}`)} aria-label={t("org.requestLabel")}
          aria-invalid={over} aria-describedby="work-length" aria-keyshortcuts="Control+Enter"
          onKeyDown={onCtrlEnter(submit)} />
        {file && <div className="work-file">
          <Icon name="file" /><span title={file.name}>{file.name}</span>
          <button disabled={busy || reading} onClick={props.remove} aria-label={t("team.remove")}><Icon name="close" size={14} /></button>
        </div>}
        <div className="work-tools">
          <input type="file" hidden ref={input} accept={acceptedFiles}
            onChange={e => { if (e.target.files?.length) props.onFiles(e.target.files); e.target.value = ""; }} />
          <button disabled={busy || reading} onClick={() => input.current?.click()} title={t("team.fileError")}>
            <Icon name="clip" size={15} />{reading ? t("common.loading") : t("team.attach")}
          </button>
          <label className="work-template">
            <Icon name="ai" size={15} />{t("team.templates")}<Icon name="down" size={12} />
            <select aria-label={t("team.templates")} value="" disabled={busy}
              onChange={e => {
                const text = t(`team.prompt.${mode}.${e.target.value}`);
                props.setPrompt(prompt.trim() ? prompt.trimEnd() + "\n" + text : text);
                editor.current?.focus();
              }}>
              <option value="" disabled>{t("team.templates")}</option>
              {[0, 1, 2].map(i => <option key={i} value={i}>{t(`team.${mode}.${i}`)}</option>)}
            </select>
          </label>
          <span id="work-length">{length} / {teamLimit}</span>
        </div>
      </div>
      {over && <div role="alert" className="warn">{t("team.limit", { count: length - teamLimit })}</div>}
      <button className="work-send primary" disabled={blocked} onClick={submit} title={t("common.ctrlEnter")}>
        <Icon name="send" size={17} />
        {emergency ? t("team.paused") : busy ? t("org.assigning") : active ? t("team.wait") : t("team.start")}
        {!active && !emergency && <kbd aria-hidden="true">Ctrl ↵</kbd>}
      </button>
      <details className="work-meta">
        <summary>
          <Icon name="shield" size={14} />{t("team.local")} · {mode === "code" ? "Qwen + JCode" : "Qwen3"} · {t("team.save")}
          <Icon name="down" size={13} />
        </summary>
        <p>{t("team.hint")}</p>
      </details>
    </>
  );
}
