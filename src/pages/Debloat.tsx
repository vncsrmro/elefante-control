import React, { useState, useEffect } from 'react';
import { Flag, Check, RotateCcw, Sparkles, AlertTriangle } from 'lucide-react';
import type { DebloatItem } from '../types/krnl';

interface DebloatProps {
  items: DebloatItem[];
  onApplyDebloat: (ids: string[], enable: boolean) => Promise<void>;
}

export const Debloat: React.FC<DebloatProps> = ({ items, onApplyDebloat }) => {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    // Select all unapplied items by default, plus keep applied ones checked like Galdino Control
    setSelected(new Set(items.map((i) => i.id)));
  }, [items]);

  const appliedCount = items.filter((i) => i.applied).length;

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => setSelected(new Set(items.map((i) => i.id)));
  const deselectAll = () => setSelected(new Set());

  const handleApplySelected = async () => {
    const toApply = items.filter((i) => selected.has(i.id) && !i.applied).map((i) => i.id);
    const ids = toApply.length > 0 ? toApply : Array.from(selected);
    if (ids.length === 0) return;
    setBusy(true);
    await onApplyDebloat(ids, true);
    setBusy(false);
  };

  const handleSingleAction = async (id: string, enable: boolean) => {
    setBusyId(id);
    await onApplyDebloat([id], enable);
    setBusyId(null);
  };

  return (
    <div className="space-y-6">
      {/* Header matching Galdino Control Debloat screenshot */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400 shrink-0 mt-0.5">
            <Flag className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-white">Debloat</h1>
            <p className="text-xs text-zinc-400 mt-1 max-w-4xl leading-relaxed">
              Marque o que você quer tirar do Windows e clique em Aplicar selecionados. O Essencial e o Recomendado
              também são aplicados pelo Boost do Painel. Cada item aplicado tem o próprio botão Desfazer.
            </p>
          </div>
        </div>

        <div className="px-3.5 py-1.5 rounded-[2px] bg-[#242326] border border-[#363632] text-[#bba2e9] text-xs font-mono shrink-0">
          {appliedCount} de {items.length} aplicados
        </div>
      </div>

      {/* Main Debloat Table Card */}
      <div className="rounded-[2px] bg-[#242326] border border-[#363632] overflow-hidden">
        {/* Subheader & Action Toolbar */}
        <div className="p-5 border-b border-[#231C38] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-white">Essencial e Recomendado</h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Essencial é seguro em qualquer PC. Recomendado deixa o PC mais leve, mas avisa em amarelo o que muda.
              Os dois vêm marcados quando ainda não estão aplicados.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={selectAll}
              className="px-3.5 py-2 rounded-xl bg-[#181326] hover:bg-[#221B36] border border-[#2E2448] text-xs font-semibold text-zinc-200 transition-colors"
            >
              Marcar todos
            </button>
            <button
              onClick={deselectAll}
              className="px-3.5 py-2 rounded-xl bg-[#181326] hover:bg-[#221B36] border border-[#2E2448] text-xs font-semibold text-zinc-300 transition-colors"
            >
              Desmarcar todos
            </button>
            <button
              disabled={busy || selected.size === 0}
              onClick={handleApplySelected}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-xs font-bold text-white flex items-center gap-1.5 shadow-lg shadow-purple-600/25 transition-all disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {busy ? 'Aplicando...' : `Aplicar selecionados (${selected.size})`}
            </button>
          </div>
        </div>

        {/* Table Header */}
        <div className="grid grid-cols-12 gap-3 px-5 py-2.5 bg-[#161124] border-b border-[#231C38] text-[11px] font-mono text-zinc-400">
          <div className="col-span-2 flex items-center gap-3">
            <span className="w-5" />
            <span>Nível</span>
          </div>
          <div className="col-span-3">Ajuste</div>
          <div className="col-span-5">O que faz</div>
          <div className="col-span-2 flex items-center justify-between">
            <span>Estado</span>
            <span>Ação</span>
          </div>
        </div>

        {/* Rows */}
        <div className="divide-y divide-[#1E1830]">
          {items.map((item) => {
            const checked = selected.has(item.id);
            const isBusy = busyId === item.id;
            return (
              <div
                key={item.id}
                className="grid grid-cols-12 gap-3 px-5 py-3.5 items-center hover:bg-[#161224]/70 transition-colors text-xs"
              >
                {/* Checkbox + Level Badge */}
                <div className="col-span-12 sm:col-span-2 flex items-center gap-3">
                  <button
                    onClick={() => toggleSelect(item.id)}
                    className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors shrink-0 ${
                      item.applied
                        ? 'bg-purple-500/30 border-purple-400/50 text-purple-200'
                        : checked
                        ? 'bg-emerald-500 border-emerald-400 text-zinc-950'
                        : 'bg-[#0C0914] border-[#2E2448] text-transparent'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </button>

                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border ${
                      item.level === 'essential'
                        ? 'bg-purple-500/15 text-purple-300 border-purple-500/30'
                        : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                    }`}
                  >
                    {item.level === 'essential' ? 'Essencial' : 'Recomendado'}
                  </span>
                </div>

                {/* Ajuste Name */}
                <div className="col-span-12 sm:col-span-3 font-bold text-zinc-100 leading-snug">
                  {item.name}
                </div>

                {/* O que faz */}
                <div className="col-span-12 sm:col-span-5 text-zinc-300 leading-relaxed">
                  <div>{item.description}</div>
                  {item.warning && (
                    <div className="text-[11px] text-amber-300 flex items-center gap-1 mt-1">
                      <AlertTriangle className="w-3 h-3 shrink-0" />
                      <span>{item.warning}</span>
                    </div>
                  )}
                </div>

                {/* Estado + Botão Desfazer / Aplicar */}
                <div className="col-span-12 sm:col-span-2 flex items-center justify-between gap-2">
                  <span
                    className={`text-[11px] font-medium ${
                      item.applied ? 'text-purple-300' : 'text-zinc-500'
                    }`}
                  >
                    {item.applied ? 'Já aplicado' : 'Não aplicado'}
                  </span>

                  {item.applied ? (
                    <button
                      disabled={isBusy}
                      onClick={() => handleSingleAction(item.id, false)}
                      className="px-3 py-1.5 rounded-lg bg-[#1A142B] hover:bg-purple-600/20 border border-[#322752] text-xs font-semibold text-zinc-200 flex items-center gap-1 transition-colors disabled:opacity-50"
                    >
                      <RotateCcw className="w-3 h-3" />
                      {isBusy ? '...' : 'Desfazer'}
                    </button>
                  ) : (
                    <button
                      disabled={isBusy}
                      onClick={() => handleSingleAction(item.id, true)}
                      className="px-3 py-1.5 rounded-lg bg-purple-600/20 hover:bg-purple-600/35 border border-purple-500/40 text-xs font-semibold text-purple-200 transition-colors disabled:opacity-50"
                    >
                      {isBusy ? '...' : 'Aplicar'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
