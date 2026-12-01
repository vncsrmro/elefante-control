import React from 'react';
import { Minus, Square, X, ShieldCheck, ShieldAlert, Settings } from 'lucide-react';
import elefantePurple from '../assets/elefante-purple.png';

interface TitleBarProps {
  isAdmin: boolean;
  onOpenPrefs?: () => void;
}

export const TitleBar: React.FC<TitleBarProps> = ({ isAdmin, onOpenPrefs }) => {
  return (
    <header className="h-11 bg-[#161615] border-b border-[#32322e] flex items-center justify-between px-4 select-none drag-region">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2.5">
          <img
            src={elefantePurple}
            alt="Elefante Control"
            className="w-6 h-6 object-contain"
          />
          <div className="flex items-baseline gap-1.5">
            <span className="font-sans text-sm font-bold tracking-tight text-[#efeee9]">
              elefante
            </span>
            <span className="font-mono text-[10px] tracking-[0.22em] text-[#aaa99f] uppercase">
              CONTROL
            </span>
          </div>
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-[2px] bg-[#242326] text-[#bba2e9] border border-[#363632]">
            v2.0
          </span>
        </div>

        <div
          className={`no-drag flex items-center gap-1.5 px-2 py-0.5 rounded-[2px] text-[10px] font-mono border ${
            isAdmin
              ? 'bg-[#242326] text-[#efeee9] border-[#45453d]'
              : 'bg-[#242326] text-amber-300 border-amber-500/30'
          }`}
          title={
            isAdmin
              ? 'Privilégios de Administrador ativos'
              : 'Executando como usuário padrão. Algumas chaves HKLM e serviços exigem Admin.'
          }
        >
          {isAdmin ? <ShieldCheck className="w-3 h-3 text-[#bba2e9]" /> : <ShieldAlert className="w-3 h-3" />}
          <span>{isAdmin ? 'ADMIN' : 'STANDARD'}</span>
        </div>

        <div className="hidden sm:flex items-center gap-1.5 px-2 py-0.5 rounded-[2px] text-[10px] font-mono bg-[#242326] border border-[#363632] text-[#aaa99f]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#bba2e9]" />
          <span>100% GRATUITO</span>
        </div>
      </div>

      <div className="flex items-center gap-1 no-drag">
        {onOpenPrefs && (
          <button
            onClick={onOpenPrefs}
            className="w-8 h-7 flex items-center justify-center rounded-[2px] hover:bg-[#242326] text-[#aaa99f] hover:text-[#efeee9] transition-colors"
            aria-label="Preferências"
            title="Preferências (Bandeja e Iniciar com Windows)"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          onClick={() => window.krnl?.window.minimize()}
          className="w-8 h-7 flex items-center justify-center rounded-[2px] hover:bg-[#242326] text-[#aaa99f] hover:text-[#efeee9] transition-colors"
          aria-label="Minimizar"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => window.krnl?.window.maximize()}
          className="w-8 h-7 flex items-center justify-center rounded-[2px] hover:bg-[#242326] text-[#aaa99f] hover:text-[#efeee9] transition-colors"
          aria-label="Maximizar"
        >
          <Square className="w-3 h-3" />
        </button>
        <button
          onClick={() => window.krnl?.window.close()}
          className="w-8 h-7 flex items-center justify-center rounded-[2px] hover:bg-rose-500/20 text-[#aaa99f] hover:text-rose-300 transition-colors"
          aria-label="Fechar"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
};
