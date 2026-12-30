import React, { useState } from 'react';
import { Check, Play, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatDateShort } from '../../lib/businessLogic';
import type { AiTaskType } from '../../types';
import { PageHeader, StatusText } from '../../components/ui';

const AGENT_TASKS: Array<{ type: AiTaskType; label: string; approval: boolean }> = [
  { type: 'DAILY_SALES_REPORT', label: 'Daily Sales Report', approval: false },
  { type: 'MONTHLY_SALES_REPORT', label: 'Monthly Sales Report', approval: false },
  { type: 'SALES_TREND_ANALYSIS', label: 'Sales Trend Analysis', approval: false },
  { type: 'LOW_STOCK_DETECTION', label: 'Detect Low-Stock Ingredients', approval: false },
  { type: 'EXPIRY_SCAN', label: 'Scan Approaching Expirations', approval: false },
  { type: 'DAMAGE_COST_SUMMARY', label: 'Summarize Damaged Goods Costs', approval: false },
  { type: 'REPLENISHMENT_PLAN', label: 'Prepare Stock Replenishment Plan', approval: true },
  { type: 'PROFITABILITY_ANALYSIS', label: 'Analyze Business Profitability', approval: false },
  { type: 'SEATING_SUGGESTION', label: 'Suggest Seating Arrangement', approval: true },
];

export function AdminAiAgent() {
  const { aiTasks, aiApprovals, runAiAgentTask, reviewAiApproval, notify } = useApp();
  const [tab, setTab] = useState<'tasks' | 'history' | 'approvals'>('tasks');
  const [runningType, setRunningType] = useState<string | null>(null);
  const [instruction, setInstruction] = useState('');

  const pendingCount = aiApprovals.filter((a) => a.status === 'PENDING').length;

  const execute = async (taskType: AiTaskType) => {
    setRunningType(taskType);
    try {
      await runAiAgentTask(taskType, instruction);
      setInstruction('');
      setTab(taskType === 'REPLENISHMENT_PLAN' || taskType === 'SEATING_SUGGESTION' ? 'approvals' : 'history');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Agent execution failed.', 'error');
    } finally {
      setRunningType(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Business Agent"
        description="Execute structured operational tasks with server-side tool permission checks. Proposals affecting purchases or seating always require human admin approval."
      />

      <div className="flex items-center gap-1 p-1 bg-[#F8F0D9] rounded-lg w-fit">
        <button type="button" onClick={() => setTab('tasks')} className={`px-3.5 py-2 rounded-md text-xs font-semibold ${tab === 'tasks' ? 'bg-white text-[#861319] shadow-sm' : 'text-[#5C534A]'}`}>
          Run Agent Task
        </button>
        <button type="button" onClick={() => setTab('history')} className={`px-3.5 py-2 rounded-md text-xs font-semibold ${tab === 'history' ? 'bg-white text-[#861319] shadow-sm' : 'text-[#5C534A]'}`}>
          Task History ({aiTasks.length})
        </button>
        <button type="button" onClick={() => setTab('approvals')} className={`px-3.5 py-2 rounded-md text-xs font-semibold ${tab === 'approvals' ? 'bg-white text-[#861319] shadow-sm' : 'text-[#5C534A]'}`}>
          Approvals ({pendingCount} pending)
        </button>
      </div>

      {tab === 'tasks' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-[#242424]/10 p-5">
            <label className="block text-sm">
              <span className="font-medium text-[#242424]">Optional Admin Instruction</span>
              <input
                type="text"
                value={instruction}
                onChange={(e) => setInstruction(e.target.value)}
                placeholder="e.g. Focus on weekend family dining demand..."
                className="mt-1.5 w-full px-3.5 py-2 rounded-lg border border-[#242424]/20 text-sm"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {AGENT_TASKS.map((t) => (
              <div key={t.type} className="bg-white rounded-xl border border-[#242424]/10 p-5 flex flex-col justify-between gap-4">
                <div>
                  <h3 className="font-semibold text-[#242424]">{t.label}</h3>
                  <p className="mt-1 text-xs text-[#5C534A]">
                    {t.approval ? 'Requires human approval before any action applies.' : 'Read-only analysis & audit log.'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={runningType !== null}
                  onClick={() => execute(t.type)}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-lg bg-[#861319] text-[#F8F0D9] text-xs font-semibold hover:bg-[#630c11] disabled:opacity-60"
                >
                  <Play className="w-3.5 h-3.5" />
                  {runningType === t.type ? 'Running...' : 'Execute Task'}
                </button>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-xl bg-[#FAF9F6] border border-[#242424]/10 text-xs text-[#5C534A]">
            Server-side blocked actions: The agent is strictly prohibited from verifying payments, changing menu prices, deleting financial records, certifying food safety, or self-approving proposals.
          </div>
        </div>
      )}

      {tab === 'history' && (
        <div className="bg-white rounded-xl border border-[#242424]/10 divide-y divide-[#242424]/10">
          {aiTasks.map((task) => (
            <div key={task.id} className="p-5 space-y-1.5 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold text-[#242424]">{task.title}</h3>
                <div className="flex items-center gap-3 text-xs">
                  <span className="text-[#5C534A]">{task.source === 'GEMINI' ? 'Gemini API' : 'Server Rule Analysis'}</span>
                  <StatusText status={task.status} />
                  <span className="text-[#5C534A]">{formatDateShort(task.createdAt)}</span>
                </div>
              </div>
              <p className="text-[#5C534A] leading-relaxed">{task.summary}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'approvals' && (
        <div className="space-y-4">
          {aiApprovals.map((app) => (
            <div key={app.id} className="bg-white rounded-xl border border-[#242424]/10 p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-[#242424]">{app.title}</h3>
                  <p className="text-xs text-[#5C534A] mt-0.5">{app.proposalType.replace(/_/g, ' ')} · {formatDateShort(app.createdAt)}</p>
                </div>
                <StatusText status={app.status} />
              </div>
              <p className="text-sm text-[#5C534A]">{app.rationale}</p>
              <pre className="p-3 rounded-lg bg-[#FAF9F6] border border-[#242424]/10 text-xs font-mono overflow-x-auto">
                {JSON.stringify(app.proposedAction, null, 2)}
              </pre>
              {app.status === 'PENDING' ? (
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => reviewAiApproval(app.id, 'APPROVED')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1E6B3A] text-white text-xs font-semibold"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Approve Proposal
                  </button>
                  <button
                    type="button"
                    onClick={() => reviewAiApproval(app.id, 'REJECTED')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#861319]/30 text-[#861319] text-xs font-semibold"
                  >
                    <X className="w-3.5 h-3.5" />
                    Reject
                  </button>
                </div>
              ) : (
                <p className="text-xs text-[#5C534A]">
                  Reviewed by {app.reviewedBy ?? 'Admin'} ({app.status}).
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
