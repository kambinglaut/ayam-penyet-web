import React, { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { calculateFinancialSummary, computeInventoryAlerts } from '../../lib/businessLogic';
import { PageHeader } from '../../components/ui';

interface ChatMsg {
  role: 'user' | 'assistant' | 'error';
  text: string;
}

export function AdminAiAssistant() {
  const { orders, ingredients, bookkeeping, damagedGoods, reservations } = useApp();
  const [aiStatus, setAiStatus] = useState<{ configured: boolean; message: string } | null>(null);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([]);

  useEffect(() => {
    fetch('/api/ai/status')
      .then((r) => r.json())
      .then((d) => setAiStatus({ configured: Boolean(d.configured), message: d.message }))
      .catch(() => setAiStatus({ configured: false, message: 'Unable to check server AI status.' }));
  }, []);

  const ask = async (e: React.FormEvent) => {
    e.preventDefault();
    const question = input.trim();
    if (!question) return;
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: question }]);
    setLoading(true);
    try {
      const fin = calculateFinancialSummary(bookkeeping);
      const alerts = computeInventoryAlerts(ingredients);
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          businessContext: {
            financialSummary: fin,
            orderCount: orders.length,
            reservationCount: reservations.length,
            lowStock: alerts.lowStock.map((i) => ({ name: i.name, qty: i.quantity, min: i.minThreshold, unit: i.unit })),
            expiringSoon: alerts.expiringSoon.map((i) => ({ name: i.name, expiryDate: i.expiryDate })),
            damagedLossTotal: damagedGoods.reduce((s, d) => s + d.estimatedCost, 0),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessages((prev) => [...prev, { role: 'error', text: data.error || 'AI service unavailable.' }]);
      } else {
        setMessages((prev) => [...prev, { role: 'assistant', text: data.answer }]);
      }
    } catch {
      setMessages((prev) => [...prev, { role: 'error', text: 'Failed to reach server AI endpoint.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="AI Business Assistant"
        description="Read-only conversational analyst grounded strictly in authorized AYAM PENYET 88 business records. Cannot mutate prices, verify payments, or delete entries."
      />

      {aiStatus && !aiStatus.configured && (
        <div className="p-4 rounded-xl bg-[#F8F0D9] border border-[#D9A441] text-sm text-[#242424]">
          <strong className="block font-semibold">Configuration Required</strong>
          <p className="mt-1 text-xs text-[#5C534A]">
            {aiStatus.message} Add the secret in Settings &gt; Secrets to enable live Gemini responses. This interface will not simulate AI answers when credentials are absent.
          </p>
        </div>
      )}

      <div className="bg-white rounded-xl border border-[#242424]/10 flex flex-col min-h-[420px]">
        <div className="flex-1 p-5 space-y-4 overflow-y-auto">
          {messages.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <p className="text-sm text-[#5C534A]">Ask a question about revenue, net profit, low-stock ingredients, or waste losses.</p>
              <div className="flex flex-wrap justify-center gap-2">
                {[
                  'Summarize our net operating profit vs gross revenue.',
                  'Which ingredients are below minimum stock or expiring soon?',
                  'How much waste cost has been recorded so far?',
                ].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => setInput(prompt)}
                    className="px-3 py-1.5 rounded-lg border border-[#242424]/15 text-xs text-[#242424] hover:bg-[#F8F0D9]"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m, idx) => (
              <div
                key={idx}
                className={`p-3.5 rounded-lg text-sm leading-relaxed max-w-2xl ${
                  m.role === 'user'
                    ? 'ml-auto bg-[#861319] text-[#F8F0D9]'
                    : m.role === 'error'
                      ? 'bg-[#861319]/10 text-[#861319] border border-[#861319]/20'
                      : 'bg-[#FBF7EC] text-[#242424] border border-[#242424]/10'
                }`}
              >
                {m.text}
              </div>
            ))
          )}
          {loading && <p className="text-xs text-[#5C534A]">Querying authorized business snapshot...</p>}
        </div>

        <form onSubmit={ask} className="p-4 border-t border-[#242424]/10 flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about sales trends, expenses, or stock alerts..."
            className="flex-1 px-3.5 py-2.5 rounded-lg border border-[#242424]/20 text-sm"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#861319] text-[#F8F0D9] text-sm font-semibold disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
            Ask
          </button>
        </form>
      </div>
    </div>
  );
}
