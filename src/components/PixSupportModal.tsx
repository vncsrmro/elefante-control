import React, { useState } from 'react';
import { Coffee, Copy, Check, X } from 'lucide-react';
import pixQr from '../assets/pix-qr.svg';
import pixPayload from '../assets/pix-payload.json';

export const PIX_CONFIG = {
  key: pixPayload.key,
  recipient: pixPayload.recipient,
  city: pixPayload.city,
  brCode: pixPayload.brCode,
  label: 'Apoie o desenvolvimento',
};

interface PixSupportModalProps {
  open: boolean;
  onClose: () => void;
}

export const PixSupportModal: React.FC<PixSupportModalProps> = ({ open, onClose }) => {
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  if (!open) return null;

  const handleCopyKey = async () => {
    try {
      await navigator.clipboard.writeText(PIX_CONFIG.key);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2400);
    } catch {
      // Fallback
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(PIX_CONFIG.brCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2400);
    } catch {
      // Fallback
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
              100% GRATUITO · SEM PAYWALL
            </span>
            <h2 className="text-2xl font-medium tracking-tight text-[#efeee9] mt-1.5 leading-tight">
              Curtiu o Elefante? Pague um{' '}
              <span className="font-editorial-em text-[#bba2e9]">café.</span>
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

        <p className="text-xs text-[#aaa99f] leading-relaxed mt-3">
          O Elefante Control é 100% gratuito e sem recursos travados. Se ele ajudou a deixar o seu PC no seu
          ritmo, você pode apoiar o projeto com qualquer valor via Pix.
        </p>

        <div className="mt-5 p-4 bg-[#1c1c1b] border border-[#363632] rounded-[2px] flex flex-col items-center">
          <div className="w-44 h-44 bg-[#efeee9] p-1.5 rounded-[2px] flex items-center justify-center">
            <img
              src={pixQr}
              alt="QR Code Pix pix@romei.ro"
              className="w-full h-full object-contain"
            />
          </div>

          <div className="mt-3 text-center">
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#aaa99f]">
              {PIX_CONFIG.recipient} · {PIX_CONFIG.city}
            </div>
          </div>

          <div className="mt-3 w-full flex items-center gap-2">
            <div className="flex-1 px-3 py-2 bg-[#242326] border border-[#363632] rounded-[2px] font-mono text-xs text-[#efeee9] truncate">
              {PIX_CONFIG.key}
            </div>
            <button
              onClick={handleCopyKey}
              className="px-3.5 py-2 rounded-[2px] bg-[#efeee9] hover:bg-[#7350b9] text-[#1c1c1b] hover:text-[#efeee9] font-medium text-xs flex items-center gap-1.5 transition-colors shrink-0"
            >
              {copiedKey ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedKey ? 'Copiado ✓' : 'Copiar chave'}
            </button>
          </div>

          <button
            onClick={handleCopyCode}
            className="mt-2.5 text-[11px] font-mono text-[#aaa99f] hover:text-[#bba2e9] underline underline-offset-4 transition-colors"
          >
            {copiedCode ? 'Pix Copia e Cola copiado ✓' : 'Copiar código Pix Copia e Cola'}
          </button>
        </div>

        <div className="mt-4 flex items-center justify-between text-[11px] font-mono text-[#aaa99f]">
          <span className="inline-flex items-center gap-1.5">
            <Coffee className="w-3.5 h-3.5 text-[#bba2e9]" />
            {PIX_CONFIG.label}
          </span>
          <span>Obrigado pelo apoio!</span>
        </div>
      </div>
    </div>
  );
};
