import { useEffect, useRef, useState } from "react";
import type { OrgNode, OrgStatus } from "../../../shared/officeEntity.js";
import { messageText, useT } from "../i18n/index.js";
import { decideTask, errorText, runDesktop } from "../lib/api.js";
import { useSettings } from "../store/settings.js";
import { isActive, teamSteps } from "./assignment.js";
import { ResultText } from "./ResultText.js";
import { WorkspaceIcon as Icon } from "./WorkspaceIcon.js";

type Step = ReturnType<typeof teamSteps>[number];

function statusKey(status: OrgStatus) {
  return status === "done" ? "team.done" : status === "rejected" ? "team.cancelled" : "org.status." + status;
}

function ResultDialog({ root, steps, initial, close, report }: {
  root: OrgNode; steps: Step[]; initial: number; close: () => void; report: () => void;
}) {
  const t = useT();
  const ref = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(initial);
  const [notice, setNotice] = useState("");
  async function copy(content: string) {
    try {
      await navigator.clipboard.writeText(content);
      setNotice(t("common.copied"));
    } catch { setNotice(t("jc.manual")); }
  }
  const current = steps.find(s => s.index === index);
  const text = current?.node.result || (current?.node.error && messageText(t, current.node.error)) || "";
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog className="work-dialog" ref={ref} aria-labelledby="work-dialog-title" onCancel={close}>
      <header>
        <h2 id="work-dialog-title">{root.title}</h2>
        <button onClick={close} aria-label={t("common.close")}><Icon name="close" size={20} /></button>
      </header>
      <div className="work-views" role="group" aria-label={t("org.flow")}>
        {steps.map(s => <button key={s.node.id} aria-pressed={index === s.index}
          disabled={!s.node.result && !s.node.error} onClick={() => { setIndex(s.index); setNotice(""); }}>
          {t(s.key)}
        </button>)}
      </div>
      <ResultText key={index} text={text || t("team.stageEmpty")} copy={copy} />
      {root.outputFile && <button className="work-path" title={t("pc.workspace")} onClick={() => {
        void runDesktop("workspace").catch(e => setNotice(errorText(t, e)));
      }}><Icon name="folder" />{root.outputFile}</button>}
      <footer>
        <span role="status">{notice}</span>
        {!isActive(root.status) && <button onClick={report}><Icon name="download" />{t("org.report.download")}</button>}
        <button className="work-copy" disabled={!text} onClick={() => void copy(text)}><Icon name="copy" />{t("common.copy")}</button>
      </footer>
    </dialog>
  );
}

function CancelStep({ taskId }: { taskId: string }) {
  const t = useT();
  const [confirm, setConfirm] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState("");
  async function cancel() {
    setWaiting(true);
    setError("");
    try {
      await decideTask(taskId, "cancel");
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setWaiting(false);
      setConfirm(false);
    }
  }
  return (
    <div className="work-cancel">
      {confirm ? <>
        <span>{t("team.confirmCancel")}</span>
        <button disabled={waiting} onClick={() => setConfirm(false)}>{t("team.keep")}</button>
        <button className="work-stop" disabled={waiting} onClick={() => void cancel()}>{t("team.cancel")}</button>
      </> : <button className="work-stop" onClick={() => setConfirm(true)}><Icon name="stop" />{t("team.cancel")}</button>}
      {error && <span role="alert">{error}</span>}
    </div>
  );
}

export function TeamRun({ root, org, first, report }: {
  root: OrgNode; org: Record<string, OrgNode>; first: boolean; report: () => void;
}) {
  const t = useT();
  const lang = useSettings(s => s.lang);
  const [expanded, setExpanded] = useState<boolean>();
  const [view, setView] = useState<number>();
  const active = isActive(root.status);
  const open = expanded ?? (first || active);
  const steps = teamSteps(root, org);
  const taskId = steps.find(s => s.taskId)?.taskId;
  const date = new Date(root.createdAt);
  const when = Number.isFinite(date.getTime()) ? date.toLocaleString(lang, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }) : "";
  const progress = steps.filter(s => s.node.status === "done").length;
  const draft = steps.find(s => s.index === 1 && s.node.result);
  return (
    <li className="work-run">
      <button className="work-run-head" aria-expanded={open} onClick={() => setExpanded(!open)} title={root.title}>
        <span className="work-name">{root.title}</span>
        <span className={`work-state ${root.status}`}>
          {t(statusKey(root.status))}{root.status === "running" && steps.length > 0 && ` · ${Math.min(progress + 1, 3)}/3`}
        </span>
        <Icon name="down" size={15} />
      </button>
      {open && <>
        <ol className="work-steps">
          {steps.map(({ node, index, key, model, worker }) => (
            <li key={node.id} className={node.status}>
              <button onClick={() => setView(index)} disabled={!node.result && !node.error}
                aria-label={`${t(key)} · ${worker} · ${model} · ${t(statusKey(node.status))}`} title={node.title}>
                <span className="work-node">{node.status === "done" ? <Icon name="check" size={13} /> :
                  node.status === "failed" ? <Icon name="alert" size={15} /> :
                  node.status === "rejected" ? <Icon name="close" size={13} /> : index + 1}</span>
                <span>{t(key)}</span>
                <span className="work-person">{!worker ? t(statusKey(node.status)) : worker + " · " + model}</span>
                <Icon name="forward" size={13} />
              </button>
            </li>
          ))}
        </ol>
        {root.error && <p role="alert" className="work-failure">{messageText(t, root.error)}</p>}
        {active && taskId && <CancelStep key={taskId} taskId={taskId} />}
        {!active && <div className="work-actions">
          {draft && <button className="work-result" onClick={() => setView(draft.index)}>
            <Icon name="file" />{t("team.view")}
          </button>}
          <time dateTime={root.createdAt}>{when}</time>
          <button aria-label={t("org.report.download")} title={t("org.report.download")} onClick={report}>
            <Icon name="download" />
          </button>
        </div>}
      </>}
      {view !== undefined && <ResultDialog root={root} steps={steps} initial={view} close={() => setView(undefined)} report={report} />}
    </li>
  );
}
