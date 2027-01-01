import React, { useState } from 'react';
import {
  Plus,
  Play,
  Pause,
  Trash2,
  Zap,
  X
} from 'lucide-react';
import { useCeleste } from '../../../context/CelesteContext';
import { useNotification } from '../../../context/NotificationContext';
import { CrmAutoReplyTriggerType, CrmLeadPlatform } from '../../../types';
import { CRM_PLATFORM_META } from '../../../data/mockCrmData';
import { PlatformLabel } from './crmHelpers';

const TRIGGER_LABELS: Record<CrmAutoReplyTriggerType, string> = {
  keyword: 'Keyword Match',
  greeting: 'First Contact Greeting',
  away: 'Off-Hours / Away',
  story_mention: 'Instagram Story Mention',
  lead_form: 'Instant Lead Form Reply'
};

export const CrmAutoRepliesScreen: React.FC = () => {
  const {
    crmAutoReplies,
    whatsappTemplates,
    createCrmAutoReply,
    updateCrmAutoReply,
    deleteCrmAutoReply,
    evaluateAutoReplyForText
  } = useCeleste();
  const { notifySuccess, notifyWarning, confirm } = useNotification();

  // Live Simulator state
  const [simPlatform, setSimPlatform] = useState<CrmLeadPlatform>('whatsapp');
  const [simText, setSimText] = useState('Hi, what is the price for a sunset yacht charter?');
  const [simResult, setSimResult] = useState<{
    matchedName?: string;
    replyText?: string;
    tested: boolean;
  }>({ tested: false });

  // Create Rule Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [ruleForm, setRuleForm] = useState({
    name: '',
    triggerType: 'keyword' as CrmAutoReplyTriggerType,
    platforms: ['whatsapp', 'instagram', 'facebook'] as CrmLeadPlatform[],
    keywordsInput: 'price, availability, yacht',
    matchMode: 'contains' as 'contains' | 'exact',
    replyText: '',
    linkedTemplateId: '',
    delaySeconds: 2
  });

  const handleRunSimulator = (e: React.FormEvent) => {
    e.preventDefault();
    const match = evaluateAutoReplyForText(simPlatform, simText, true);
    if (match) {
      setSimResult({
        tested: true,
        matchedName: match.name,
        replyText: match.replyText
      });
      notifySuccess(`Matched rule "${match.name}" on ${CRM_PLATFORM_META[simPlatform].shortLabel}.`);
    } else {
      setSimResult({ tested: true });
      notifyWarning('No active Auto-Reply rule matched this sample text.');
    }
  };

  const toggleFormPlatform = (plat: CrmLeadPlatform) => {
    setRuleForm((prev) => ({
      ...prev,
      platforms: prev.platforms.includes(plat)
        ? prev.platforms.filter((p) => p !== plat)
        : [...prev.platforms, plat]
    }));
  };

  const handleCreateRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleForm.name.trim() || !ruleForm.replyText.trim()) {
      notifyWarning('Rule name and automated response text are required.');
      return;
    }
    if (ruleForm.platforms.length === 0) {
      notifyWarning('Select at least one platform channel.');
      return;
    }
    const keywords = ruleForm.keywordsInput
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);

    const created = createCrmAutoReply({
      name: ruleForm.name.trim(),
      triggerType: ruleForm.triggerType,
      platforms: ruleForm.platforms,
      keywords,
      matchMode: ruleForm.matchMode,
      replyText: ruleForm.replyText.trim(),
      linkedTemplateId: ruleForm.linkedTemplateId || undefined,
      delaySeconds: Math.max(0, Number(ruleForm.delaySeconds || 0)),
      enabled: true
    });

    setIsModalOpen(false);
    setRuleForm({
      name: '',
      triggerType: 'keyword',
      platforms: ['whatsapp', 'instagram', 'facebook'],
      keywordsInput: 'price, availability, yacht',
      matchMode: 'contains',
      replyText: '',
      linkedTemplateId: '',
      delaySeconds: 2
    });
    notifySuccess(`Created Auto-Reply rule "${created.name}".`);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
      {/* Left: Rules List */}
      <div className="xl:col-span-8 space-y-3">
        <div className="bg-white border border-slate-200 rounded-[12px] p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Omnichannel Auto-Reply &amp; Keyword Rules
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Respond automatically to WhatsApp chats, Instagram Story DMs, and Meta Lead Ads 24/7
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="min-h-[36px] px-3.5 py-1.5 rounded-[8px] bg-[#00388f] hover:bg-[#002d73] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Auto-Reply</span>
          </button>
        </div>

        <div className="space-y-3">
          {crmAutoReplies.map((rule) => (
            <div
              key={rule.id}
              className="bg-white border border-slate-200 rounded-[12px] p-4 space-y-2.5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-slate-900 text-sm">{rule.name}</span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="text-slate-600 font-medium">
                      {TRIGGER_LABELS[rule.triggerType]}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span
                      className={
                        rule.enabled
                          ? 'text-emerald-700 font-semibold'
                          : 'text-slate-500 font-medium'
                      }
                    >
                      {rule.enabled ? 'Active' : 'Paused'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                    <span>
                      Keywords:{' '}
                      <strong className="font-mono text-slate-700">
                        {rule.keywords.join(', ') || 'Any Greeting'}
                      </strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">Delay {rule.delaySeconds}s</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{rule.triggerCount} fires</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => updateCrmAutoReply(rule.id, { enabled: !rule.enabled })}
                    className={`px-2.5 py-1.5 rounded-[8px] border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                      rule.enabled
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    {rule.enabled ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{rule.enabled ? 'Pause' : 'Enable'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await confirm({
                        title: 'Delete Auto-Reply?',
                        message: `Delete "${rule.name}" from automated CRM rules?`,
                        confirmLabel: 'Delete',
                        severity: 'warning'
                      });
                      if (ok) {
                        deleteCrmAutoReply(rule.id);
                        notifyWarning(`Deleted rule "${rule.name}".`);
                      }
                    }}
                    className="p-1.5 rounded-[8px] border border-slate-200 text-slate-400 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                    title="Delete rule"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="bg-[#f4f5f8] border border-slate-200/80 rounded-[8px] p-3 text-xs text-slate-800 leading-relaxed">
                {rule.replyText}
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                <span>Active Channels:</span>
                {rule.platforms.map((plat) => (
                  <PlatformLabel key={plat} platform={plat} short />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right: Interactive Live Auto-Reply Tester */}
      <div className="xl:col-span-4 bg-white border border-slate-200 rounded-[12px] p-4 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Live Trigger Simulator</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Test how an incoming guest message matches your active bot rules
          </p>
        </div>

        <form onSubmit={handleRunSimulator} className="space-y-3 text-xs">
          <label className="block space-y-1">
            <span className="font-semibold text-slate-700">Inbound Platform</span>
            <select
              value={simPlatform}
              onChange={(e) => setSimPlatform(e.target.value as CrmLeadPlatform)}
              className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-2.5 py-1.5"
            >
              {(['whatsapp', 'facebook', 'instagram', 'google', 'tiktok', 'website'] as CrmLeadPlatform[]).map(
                (p) => (
                  <option key={p} value={p}>
                    {CRM_PLATFORM_META[p].label}
                  </option>
                )
              )}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="font-semibold text-slate-700">Sample Guest Message</span>
            <textarea
              rows={3}
              value={simText}
              onChange={(e) => setSimText(e.target.value)}
              placeholder="e.g. Where is your Marina pier location?"
              className="w-full border border-slate-300 rounded-[8px] px-3 py-2 text-xs text-slate-900"
            />
          </label>

          <button
            type="submit"
            className="w-full min-h-[38px] px-4 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002d73] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Test Auto-Reply Match</span>
          </button>
        </form>

        {simResult.tested && (
          <div
            className={`p-3.5 rounded-[10px] border text-xs space-y-1.5 ${
              simResult.matchedName
                ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            <div className="font-bold">
              {simResult.matchedName
                ? `Triggered: ${simResult.matchedName}`
                : 'No Matching Rule Found'}
            </div>
            {simResult.replyText ? (
              <p className="leading-relaxed">{simResult.replyText}</p>
            ) : (
              <p className="text-slate-500">
                Try keywords like &ldquo;price&rdquo;, &ldquo;pier&rdquo;, &ldquo;hello&rdquo;, or &ldquo;story&rdquo;.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Create Auto Reply Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <form
            onSubmit={handleCreateRule}
            className="bg-white border border-slate-200 rounded-[12px] w-full max-w-lg overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Create Auto-Reply Rule</h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-[8px] text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Rule Name *</span>
                <input
                  type="text"
                  required
                  value={ruleForm.name}
                  onChange={(e) => setRuleForm({ ...ruleForm, name: e.target.value })}
                  placeholder="e.g. Yacht BBQ Charter Instant Quote"
                  className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-3 py-1.5"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Trigger Type</span>
                  <select
                    value={ruleForm.triggerType}
                    onChange={(e) =>
                      setRuleForm({
                        ...ruleForm,
                        triggerType: e.target.value as CrmAutoReplyTriggerType
                      })
                    }
                    className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-2.5 py-1.5"
                  >
                    {Object.entries(TRIGGER_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Delay (Seconds)</span>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    value={ruleForm.delaySeconds}
                    onChange={(e) =>
                      setRuleForm({ ...ruleForm, delaySeconds: Number(e.target.value) })
                    }
                    className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-3 py-1.5 font-mono"
                  />
                </label>
              </div>

              <div className="space-y-1">
                <span className="font-semibold text-slate-700 block">Apply to Channels</span>
                <div className="flex flex-wrap gap-1.5">
                  {(['whatsapp', 'facebook', 'instagram', 'google', 'tiktok', 'website'] as CrmLeadPlatform[]).map(
                    (plat) => {
                      const active = ruleForm.platforms.includes(plat);
                      return (
                        <button
                          key={plat}
                          type="button"
                          onClick={() => toggleFormPlatform(plat)}
                          className={`px-2.5 py-1 rounded-[6px] border text-[11px] font-semibold cursor-pointer ${
                            active
                              ? 'bg-[#e8f0fe] border-[#00388f]/30 text-[#00388f]'
                              : 'bg-white border-slate-200 text-slate-600'
                          }`}
                        >
                          {CRM_PLATFORM_META[plat].shortLabel}
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Keywords (comma-separated)</span>
                <input
                  type="text"
                  value={ruleForm.keywordsInput}
                  onChange={(e) => setRuleForm({ ...ruleForm, keywordsInput: e.target.value })}
                  placeholder="price, bbq, yacht, sunset"
                  className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-3 py-1.5 font-mono"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Linked WhatsApp Template (Optional)</span>
                <select
                  value={ruleForm.linkedTemplateId}
                  onChange={(e) => setRuleForm({ ...ruleForm, linkedTemplateId: e.target.value })}
                  className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-2.5 py-1.5"
                >
                  <option value="">Plain automated text only</option>
                  {whatsappTemplates.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.displayName} ({tpl.name})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Automated Reply Message *</span>
                <textarea
                  rows={3}
                  required
                  value={ruleForm.replyText}
                  onChange={(e) => setRuleForm({ ...ruleForm, replyText: e.target.value })}
                  placeholder="Write the automated message sent to inbound guests..."
                  className="w-full border border-slate-300 rounded-[8px] px-3 py-2"
                />
              </label>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-3 py-1.5 rounded-[8px] bg-white border border-slate-200 font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-[8px] bg-[#00388f] text-white font-semibold cursor-pointer"
              >
                Save Auto-Reply
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
