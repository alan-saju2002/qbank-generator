'use client';

import React from 'react';
import {
  Settings,
  Upload,
  Split,
  Sliders,
  Database,
  FileSpreadsheet,
  Download,
  CheckCircle2,
} from 'lucide-react';

export interface StepItem {
  id: number;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const STEPS: StepItem[] = [
  { id: 1, label: 'Course Setup', shortLabel: 'Setup', icon: Settings },
  { id: 2, label: 'Syllabus Upload', shortLabel: 'Syllabus', icon: Upload },
  { id: 3, label: 'Parts Structure', shortLabel: 'Parts', icon: Split },
  { id: 4, label: 'K-Level Weightage', shortLabel: 'Weightage', icon: Sliders },
  { id: 5, label: 'Question Bank', shortLabel: 'Q-Bank', icon: Database },
  { id: 6, label: 'Question Paper', shortLabel: 'Paper', icon: FileSpreadsheet },
  { id: 7, label: 'Export Documents', shortLabel: 'Export', icon: Download },
];

interface StepperProps {
  currentStep: number;
  onSelectStep: (stepId: number) => void;
  maxUnlockedStep: number;
}

export function Stepper({ currentStep, onSelectStep, maxUnlockedStep }: StepperProps) {
  return (
    <nav aria-label="Progress" className="w-full bg-white rounded-xl shadow-sm border p-3 sm:p-4 mb-6">
      <ol className="flex items-center justify-between gap-1 sm:gap-2 overflow-x-auto scrollbar-none py-1">
        {STEPS.map((step, index) => {
          const isCompleted = step.id < currentStep;
          const isCurrent = step.id === currentStep;
          const isUnlocked = step.id <= maxUnlockedStep;
          const Icon = step.icon;

          return (
            <li key={step.id} className="flex-1 min-w-[70px] sm:min-w-[120px]">
              <button
                type="button"
                disabled={!isUnlocked}
                onClick={() => onSelectStep(step.id)}
                className={`w-full group flex flex-col sm:flex-row items-center gap-1.5 sm:gap-2.5 p-1.5 sm:p-2 rounded-lg text-left transition-all ${
                  isCurrent
                    ? 'bg-blue-50/80 text-blue-700 font-semibold ring-1 ring-blue-500/30'
                    : isUnlocked
                    ? 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer'
                    : 'text-slate-300 cursor-not-allowed opacity-60'
                }`}
              >
                <div
                  className={`flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg text-xs transition-colors ${
                    isCurrent
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/30'
                      : isCompleted
                      ? 'bg-emerald-100 text-emerald-700'
                      : isUnlocked
                      ? 'bg-slate-100 text-slate-700'
                      : 'bg-slate-100 text-slate-300'
                  }`}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <Icon className="h-4 w-4" />
                  )}
                </div>

                <div className="text-center sm:text-left min-w-0">
                  <div className="hidden sm:block text-[10px] text-slate-400 font-medium uppercase tracking-wider">
                    Step {step.id}
                  </div>
                  <div className="text-xs sm:text-sm truncate">
                    <span className="hidden md:inline">{step.label}</span>
                    <span className="md:hidden">{step.shortLabel}</span>
                  </div>
                </div>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

