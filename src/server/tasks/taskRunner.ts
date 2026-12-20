/**
 * Bộ điều phối tác vụ — Phase 4.
 *
 * Luồng một tác vụ:
 *   1. ƯỚC LƯỢNG chi phí token (trước khi gọi LLM)
 *   2. NẾU vượt ngưỡng → TẠO YÊU CẦU DUYỆT, dừng lại, chờ người dùng
 *   3. Kiểm tra Token Budget (ví + trần tác vụ + trần ngày)
 *   4. Gọi backend LLM (Cursor CLI trước)
 *   5. Ghi ledger + cập nhật ngân sách + đẩy trạng thái lên 3D
 */
import { randomUUID } from "node:crypto";
import type { TokenBudget, WalletKind } from "../budget/tokenBudget.js";
import type { TokenLedger, QuotaSource } from "../budget/tokenLedger.js";
import { estimateTask, type Estimation } from "../budget/estimation.js";
import { runCursorAgent, type CursorAgentMode } from "../budget/cursorAgent.js";
import type { RunLlm } from "../agent/backend.js";
import type { Lang } from "../../shared/messages.js";
import { pricingFor, estimateCost } from "../budget/estimation.js";

export type TaskStatus = "pending" | "awaiting-approval" | "running" | "done" | "failed" | "rejected";

export interface TaskRecord {
  id: string;
  title: string;
  prompt: string;
  agentId: string;
  agentName: string;
  department: string;
  status: TaskStatus;
  createdAt: string;
  startedAt?: string;
  finishedAt?: string;
  estimation?: Estimation;
  result?: string;
  outputFile?: string;
  error?: string;
  model?: string;
  backend?: string;
  tokens?: number;
  costCents?: number;
  quotaSource?: QuotaSource;
  /** Lý do cần người dùng duyệt. */
  approvalReason?: string;
  /** Khoá i18n + biến của `error` (client dịch theo ngôn ngữ người dùng). */
  errorKey?: string;
  errorVars?: Record<string, string | number>;
  /** Ngôn ngữ của người yêu cầu (lời giao việc và câu trả lời của agent). */
  lang?: Lang;
  /** Đây là tác vụ tự học (dùng ví learning). */
  wallet: WalletKind;
  /** Id nút trong cây giao việc (OrgDispatcher) nếu việc này do cấp trên giao xuống. */
  ref?: string;
}

export interface ApprovalRequest {
  id: string;
  taskId: string;
  title: string;
  agentId: string;
  agentName: string;
  department: string;
  reason: string;
  estimation: Estimation;
  createdAt: string;
}

export interface TaskRunnerDeps {
  budget: TokenBudget;
  ledger: TokenLedger;
  workspace: string;
  /** Gọi khi trạng thái tác vụ thay đổi (để đẩy lên 3D). */
  onUpdate?: (task: TaskRecord) => void;
  /** Gửi yêu cầu duyệt lên 3D. */
  onApprovalNeeded?: (req: ApprovalRequest) => void;
  /** Đọc % hạn mức Cursor hiện tại (để ghi vào ledger). */
  getCursorPercentUsed?: () => number | undefined;
  /** Model mặc định. */
  defaultModel?: string;
  /** Chỉ cho dùng "auto" (gói Free). */
  freeTierOnly?: boolean;
  /** Có cho phép tự chủ cao không (bỏ qua bước duyệt ước lượng). */
  autonomous?: boolean;
  /** Đọc động chế độ tự động hiện tại (để đổi lúc runtime không cần restart). */
  isAutonomous?: () => boolean;
  /** Được gọi khi tác vụ thất bại — để tạo đề xuất tự sửa (không tự áp dụng). */
  onSelfPropose?: (p: { agentId: string; agentName: string; title: string; rationale: string }) => void;
  /** Gọi LLM. Mặc định dùng Cursor CLI; ứng dụng thật truyền bộ chọn backend (router có công cụ / Cursor). Test thay bằng hàm giả. */
  runLlm?: RunLlm;
}

export class TaskRunner {
  private tasks = new Map<string, TaskRecord>();
  private approvals = new Map<string, ApprovalRequest>();
  private seq = 0;
  private executions = new Map<string, {
    mode?: CursorAgentMode;
    teamRun?: (signal: AbortSignal) => ReturnType<RunLlm>;
    abort: AbortController;
  }>();

  constructor(private readonly deps: TaskRunnerDeps) {}

  list(): TaskRecord[] {
    return [...this.tasks.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  get(id: string): TaskRecord | undefined {
    return this.tasks.get(id);
  }

  listApprovals(): ApprovalRequest[] {
    return [...this.approvals.values()];
  }

  /**
   * Tạo + chạy một tác vụ. Trả về bản ghi tác vụ.
   * Nếu cần duyệt → tác vụ ở trạng thái "awaiting-approval", chưa gọi LLM.
   */
  async submit(input: {
    title: string;
    prompt: string;
    agentId: string;
    agentName: string;
    department: string;
    context?: string;
    toolSteps?: number;
    mode?: CursorAgentMode;
    teamRun?: (signal: AbortSignal) => ReturnType<RunLlm>;
    wallet?: WalletKind;
    ref?: string;
    lang?: Lang;
  }): Promise<TaskRecord> {
    const id = `task_${++this.seq}_${randomUUID().slice(0, 8)}`;
    const wallet = input.wallet ?? "normal";

    const estimation = estimateTask(
      { prompt: input.prompt, context: input.context, toolSteps: input.toolSteps },
      { freeTierOnly: this.deps.freeTierOnly },
    );

    const task: TaskRecord = {
      id,
      title: input.title,
      prompt: input.prompt,
      agentId: input.agentId,
      agentName: input.agentName,
      department: input.department,
      status: "pending",
      createdAt: new Date().toISOString(),
      estimation,
      wallet,
      ref: input.ref,
      lang: input.lang,
    };
    this.tasks.set(id, task);
    this.executions.set(id, { mode: input.mode, teamRun: input.teamRun, abort: new AbortController() });

    // Bước 1: cần người dùng duyệt?
    const autonomous = this.deps.isAutonomous?.() ?? this.deps.autonomous ?? false;
    if (estimation.needsApproval && !autonomous) {
      task.status = "awaiting-approval";
      task.approvalReason = estimation.reason;
      const req: ApprovalRequest = {
        id: `apr_${id}`,
        taskId: id,
        title: input.title,
        agentId: input.agentId,
        agentName: input.agentName,
        department: input.department,
        reason: estimation.reason ?? "",
        estimation,
        createdAt: new Date().toISOString(),
      };
      this.approvals.set(req.id, req);
      this.deps.onApprovalNeeded?.(req);
      this.#emit(task);
      return task;
    }

    await this.#run(task);
    return task;
  }

  /** Người dùng duyệt yêu cầu → chạy tiếp. */
  async approve(approvalId: string): Promise<TaskRecord | undefined> {
    const req = this.approvals.get(approvalId);
    if (!req) return undefined;
    this.approvals.delete(approvalId);
    const task = this.tasks.get(req.taskId);
    if (!task) return undefined;
    task.status = "pending";
    task.approvalReason = undefined;
    await this.#run(task);
    return task;
  }

  /** Người dùng từ chối. */
  reject(approvalId: string): TaskRecord | undefined {
    const req = this.approvals.get(approvalId);
    if (!req) return undefined;
    this.approvals.delete(approvalId);
    const task = this.tasks.get(req.taskId);
    if (!task) return undefined;
    task.status = "rejected";
    task.finishedAt = new Date().toISOString();
    task.error = "Người dùng từ chối.";
    this.#emit(task);
    return task;
  }

  /** Hủy tác vụ đang chờ duyệt hoặc đang chạy. */
  cancel(taskId: string): TaskRecord | undefined {
    const task = this.tasks.get(taskId);
    if (!task) return undefined;
    if (task.finishedAt) return task;
    this.approvals.delete("apr_" + taskId);
    this.executions.get(taskId)?.abort.abort();
    task.status = "rejected";
    task.error = "Đã hủy.";
    task.errorKey = "err.task.cancelled";
    task.finishedAt = new Date().toISOString();
    this.#emit(task);
    return task;
  }

  async #run(task: TaskRecord): Promise<void> {
    // Bước 2: kiểm tra ngân sách
    const est = task.estimation!;

    // Trần mỗi tác vụ là chốt chặn CỨNG — kể cả ở chế độ tự chủ cao,
    // nếu không thì một yêu cầu khổng lồ sẽ đốt sạch hạn mức.
    const perTaskLimit = this.deps.budget.getPerTaskLimit();
    if (est.estimatedTokens > perTaskLimit) {
      task.status = "failed";
      task.error = `Ước lượng ${est.estimatedTokens.toLocaleString()} token vượt trần mỗi tác vụ (${perTaskLimit.toLocaleString()}). Hãy chia nhỏ tác vụ.`;
      task.errorKey = "err.budget.overTask";
      task.errorVars = { tokens: est.estimatedTokens.toLocaleString(), limit: perTaskLimit.toLocaleString() };
      task.finishedAt = new Date().toISOString();
      this.#emit(task);
      return;
    }

    if (!this.deps.budget.canSpend(task.wallet, est.estimatedTokens)) {
      task.status = "failed";
      task.error = "Không đủ hạn mức token để chạy tác vụ này.";
      task.errorKey = "err.budget.insufficient";
      task.finishedAt = new Date().toISOString();
      this.#emit(task);
      return;
    }

    task.status = "running";
    task.startedAt = new Date().toISOString();
    task.model = this.deps.defaultModel ?? est.suggestedModel;
    const { teamRun: team, mode, abort: { signal } } = this.executions.get(task.id)!;
    task.backend = team ? "local-team" : "cursor-agent";
    this.#emit(task);

    if (signal.aborted) return;
    const run: RunLlm = this.deps.runLlm ?? runCursorAgent;
    let result: Awaited<ReturnType<RunLlm>>;
    try {
      result = team ? await team(signal) : await run({
        prompt: task.prompt,
        workspace: this.deps.workspace,
        model: task.model,
        mode,
        timeoutMs: 120_000,
        agentId: task.agentId,
        agentName: task.agentName,
        department: task.department,
        lang: task.lang,
        taskId: task.id,
        signal,
      });
    } catch (error) {
      if (signal.aborted) return;
      task.status = "failed";
      task.error = error instanceof Error ? error.message : "Lỗi khi chạy tác vụ.";
      task.finishedAt = new Date().toISOString();
      this.#emit(task);
      return;
    }
    // Một số backend vẫn trả kết quả sau khi người dùng đã hủy.
    if (signal.aborted) return;
    task.outputFile = result.outputFile;
    const backend = result.backend ?? "cursor-agent";
    task.backend = backend;
    if (result.model) task.model = result.model;

    // Bước 3: ghi ledger + trừ ngân sách
    const usage = result.usage;
    const totalTokens = usage.inputTokens + usage.outputTokens + usage.cacheReadTokens + usage.cacheWriteTokens;
    const pricing = pricingFor(task.model ?? "auto");
    const costCents = team ? 0 : estimateCost(pricing, usage.inputTokens, usage.outputTokens, usage.cacheReadTokens) * 100;

    const quotaSource: QuotaSource = result.usageSource === "provider-usage" ? "provider-usage" : totalTokens > 0 ? "cli-usage" : "estimated";
    this.deps.ledger.add({
      taskId: task.id,
      department: task.department,
      agentId: task.agentId,
      agentName: task.agentName,
      model: task.model ?? "auto",
      backend,
      inputTokens: usage.inputTokens,
      outputTokens: usage.outputTokens,
      cacheReadTokens: usage.cacheReadTokens,
      cacheWriteTokens: usage.cacheWriteTokens,
      costCents,
      wallet: task.wallet,
      cursorPercentUsed: this.deps.getCursorPercentUsed?.(),
      quotaSource,
      durationMs: result.durationMs,
      ok: result.ok,
      error: result.error,
    });

    if (totalTokens > 0) {
      this.deps.budget.spend(task.wallet, totalTokens);
    }

    task.tokens = totalTokens;
    task.costCents = costCents;
    task.quotaSource = quotaSource;

    if (result.ok) {
      task.status = "done";
      task.result = result.text;
    } else {
      task.status = "failed";
      task.error = result.error ?? "Lỗi không xác định.";
      task.errorKey = result.errorKey;
      task.errorVars = result.errorVars;
      if (result.quotaExhausted) {
        task.errorKey = "err.cursor.quota";
        task.errorVars = { detail: task.error };
        task.error = `Đã chạm hạn mức Cursor: ${task.error}`;
      }
      // Tự đề xuất sửa (self-dev): agent không tự sửa mã, chỉ tạo đề xuất.
      if (!team) this.deps.onSelfPropose?.({
        agentId: task.agentId,
        agentName: task.agentName,
        title: `Xử lý lỗi: ${task.title}`,
        rationale: `Tác vụ thất bại với lỗi: ${task.error}`,
      });
    }
    task.finishedAt = new Date().toISOString();
    this.#emit(task);
  }

  #emit(task: TaskRecord): void {
    if (task.finishedAt) this.executions.delete(task.id);
    this.deps.onUpdate?.(task);
  }
}
