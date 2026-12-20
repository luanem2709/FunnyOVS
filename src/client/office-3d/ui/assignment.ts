import type { OrgNode, OrgStatus } from "../../../shared/officeEntity.js";

export type TeamMode = "office" | "code";
export type Attachment = { name: string; text: string };
export const teamLimit = 4000;
export const acceptedFiles = ".txt,.md,.csv,.json,.js,.jsx,.ts,.tsx,.py,.css,.html,.go,.rs,.java,.cs,.cpp";

export async function readAttachment(input: File): Promise<Attachment> {
  const ext = input.name.slice(input.name.lastIndexOf(".")).toLowerCase();
  if (input.size > 16_000 || !acceptedFiles.split(",").includes(ext)) throw new Error("Unsupported file");
  const text = new TextDecoder("utf-8", { fatal: true }).decode(await input.arrayBuffer());
  if (text.includes("\0") || !text.trim() || text.length > 3800) throw new Error("Invalid text");
  return { name: input.name, text };
}

export function teamRequest(prompt: string, attachment?: Attachment): string {
  return prompt.trim() + (attachment ? "\n\n<document>\n" + attachment.text + "\n</document>" : "");
}

export function isActive(status: OrgStatus): boolean {
  return status === "pending" || status === "running" || status === "awaiting-approval";
}

/** Ưu tiên việc đang chạy ngay cả khi đã có nhiều bản ghi mới hơn. */
export function orderedRoots(org: Record<string, OrgNode>) {
  return Object.values(org).filter(n => !n.parentId).sort((a, b) => {
    const priority = (n: OrgNode) => Number(n.planSource === "team" && isActive(n.status));
    return priority(b) - priority(a) || b.createdAt.localeCompare(a.createdAt);
  });
}

export function teamSteps(root: OrgNode, org: Record<string, OrgNode>) {
  return root.childIds.flatMap((id, i) => {
    const node = org[id];
    if (!node) return [];
    const workers = node.childIds.map(k => org[k]).filter(w => w && !w.superseded);
    const task = workers.find(w => w.kind === "work" && isActive(w.status));
    const code = i === 1 && node.department === "dispatch";
    return [{
      node,
      index: i,
      key: i === 0 ? "team.plan" : i === 1 ? (code ? "team.write" : "team.draft") : "team.review",
      model: code ? "JCode" : "Qwen",
      worker: workers.map(w => w.assigneeName).join(", "),
      taskId: task?.taskId,
    }];
  });
}
