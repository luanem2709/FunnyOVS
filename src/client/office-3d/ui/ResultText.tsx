import { Fragment, type ReactNode } from "react";
import { useT } from "../i18n/index.js";
import { WorkspaceIcon as Icon } from "./WorkspaceIcon.js";

// Only style a small, inert subset of Markdown. Never evaluate HTML or load remote assets.
function inline(line: string) {
  return line.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/g).map((part, index) => {
    if (index % 2 === 0) return part;
    return part.startsWith("`") ? <code key={index}>{part.slice(1, -1)}</code> :
      <strong key={index}>{part.slice(2, -2)}</strong>;
  });
}

export function ResultText({ text, copy }: { text: string; copy: (content: string) => void }) {
  const t = useT();
  const lines = text.replaceAll("\r\n", "\n").split("\n");
  const parts: ReactNode[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const fence = /^\s*```([\w+.#-]*)\s*$/.exec(line);
    if (fence) {
      const start = ++i;
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) i++;
      const code = lines.slice(start, i).join("\n");
      parts.push(<div key={start} className="work-code">
        <div><span>{fence[1]}</span><button onClick={() => copy(code)}><Icon name="copy" size={14} />{t("common.copy")}</button></div>
        <pre><code>{code}</code></pre>
      </div>);
      continue;
    }
    const heading = /^#{1,6}\s+(.+)$/.exec(line);
    if (heading) parts.push(<h4 key={i}>{inline(heading[1])}</h4>);
    else if (/^\s*---\s*$/.test(line)) parts.push(<hr key={i} />);
    else parts.push(<Fragment key={i}>{inline(line.replace(/^[-*] /, "• "))}{i + 1 < lines.length && "\n"}</Fragment>);
  }
  return <div className="work-text" tabIndex={0}>{parts}</div>;
}
