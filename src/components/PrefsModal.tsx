import React, { useEffect, useState } from 'react';
import { X, Cpu } from 'lucide-react';
import type { AppPrefs } from '../types/krnl';

interface PrefsModalProps {
  open: boolean;
  onClose: () => void;
}

export const PrefsModal: React.FC<PrefsModalProps> = ({ open, onClose }) => {
  const [prefs, setPrefs] = useState<AppPrefs>({
    minimizeToTray: false,
    openAtLogin: false,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !window.krnl?.app?.getPrefs) return;
    window.krnl.app.getPrefs().then(setPrefs).catch(() => {});
  }, [open]);

  if (!open) return null;

  const updatePref = async (key: keyof AppPrefs) => {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    if (window.krnl?.app?.setPrefs) {
      setSaving(true);
      try {
        const saved = await window.krnl.app.setPrefs(next);
        setPrefs(saved);
      } finally {
        setSaving(false);
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#141315]/85 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#242326] border border-[#45453d] rounded-[2px] p-6 shadow-2xl text-[#efeee9]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="font-mono text-[10px] tracking-[0.08em] uppercase text-[#bba2e9]">
              PREFERÊNCIAS · ZERO OVERHEAD
            </span>
            <h2 className="text-2xl font-medium tracking-tight text-[#efeee9] mt-1.5 leading-tight">
              Comportamento do <span className="font-editorial-em text-[#bba2e9]">aplicativo.</span>
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-[2px] border border-[#363632] text-[#aaa99f] hover:text-[#efeee9] hover:border-[#45453d] transition-colors"
            aria-label="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 p-3 bg-[#1c1c1b] border border-[#363632] rounded-[2px] flex items-start gap-2.5 text-xs text-[#aaa99f]">
          <Cpu className="w-4 h-4 text-[#bba2e9] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            Todos os ajustes de registro, energia e debloat ficam salvos direto no Windows. Você pode{' '}
            <strong className="text-[#efeee9]">fechar o Elefante completamente (0% CPU / 0 MB RAM)</strong> antes
            de jogar.
          </p>
        </div>

        <div className="mt-4 space-y-3">
          <button
            type="button"
            disabled={saving}
            onClick={() => updatePref('minimizeToTray')}
            className="w-full p-3.5 bg-[#1c1c1b] hover:bg-[#2a292e] border border-[#363632] rounded-[2px] flex items-center justify-between gap-4 text-left transition-colors"
          >
            <div>
              <div className="text-xs font-semibold text-[#efeee9]">Minimizar para a bandeja ao fechar</div>
              <div className="text-[11px] text-[#aaa99f] mt-0.5">
                Mantém o ícone perto do relógio para trocar perfis rápido (telemetria pausada).
              </div>
            </div>
            <span
              className={`w-10 h-5 rounded-[2px] p-0.5 transition-colors shrink-0 flex items-center ${
                prefs.minimizeToTray ? 'bg-[#7350b9] justify-end' : 'bg-[#363632] justify-start'
              }`}
            >
              <span className="w-4 h-4 bg-[#efeee9] rounded-[1px]" />
            </span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => updatePref('openAtLogin')}
            className="w-full p-3.5 bg-[#1c1c1b] hover:bg-[#2a292e] border border-[#363632] rounded-[2px] flex items-center justify-between gap-4 text-left transition-colors"
          >
            <div>
              <div className="text-xs font-semibold text-[#efeee9]">Iniciar junto com o Windows</div>
              <div className="text-[11px] text-[#aaa99f] mt-0.5">
                Abre automaticamente ao ligar o PC (se a bandeja estiver ativa, inicia oculto).
              </div>
            </div>
            <span
              className={`w-10 h-5 rounded-[2px] p-0.5 transition-colors shrink-0 flex items-center ${
                prefs.openAtLogin ? 'bg-[#7350b9] justify-end' : 'bg-[#363632] justify-start'
              }`}
            >
              <span className="w-4 h-4 bg-[#efeee9] rounded-[1px]" />
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
