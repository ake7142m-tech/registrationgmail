'use client';

import React from 'react';
import { CheckCircle2, XCircle, AlertTriangle, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export type ModalType = 'loading' | 'success' | 'error' | 'warning';

export interface ModalState {
  open: boolean;
  type: ModalType;
  title: string;
  text?: string;
  showConfirm?: boolean;
  showCancel?: boolean;
  onConfirm?: () => void;
}

interface ExamblogModalProps {
  modal: ModalState;
  onClose: () => void;
}

export default function ExamblogModal({ modal, onClose }: ExamblogModalProps) {
  return (
    <AnimatePresence>
      {modal.open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="examblog-modal-title"
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ duration: 0.16 }}
            className="bg-white rounded-xl p-6 max-w-[340px] w-full text-center shadow-[0_10px_25px_rgba(0,0,0,0.2)]"
          >
            <div className="flex justify-center mb-3">
              {modal.type === 'loading' && (
                <Loader2 className="w-10 h-10 text-[#0d6efd] animate-spin" />
              )}
              {modal.type === 'success' && (
                <CheckCircle2 className="w-11 h-11 text-[#198754]" />
              )}
              {modal.type === 'error' && (
                <XCircle className="w-11 h-11 text-[#dc3545]" />
              )}
              {modal.type === 'warning' && (
                <AlertTriangle className="w-11 h-11 text-[#f59e0b]" />
              )}
            </div>

            <h2
              id="examblog-modal-title"
              className="text-lg font-bold text-[#212529] mb-1.5"
            >
              {modal.title}
            </h2>

            {modal.text && (
              <p className="text-sm text-[#6c757d] mb-5">{modal.text}</p>
            )}

            {(modal.showConfirm || modal.showCancel) && (
              <div className="flex items-center justify-center gap-2.5 mt-4">
                {modal.showConfirm && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      modal.onConfirm?.();
                    }}
                    className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#0d6efd] hover:bg-[#0b5ed7] text-white text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    ยืนยัน
                  </button>
                )}
                {modal.showCancel && (
                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#dc3545] hover:bg-[#bb2d3b] text-white text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    ยกเลิก
                  </button>
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
