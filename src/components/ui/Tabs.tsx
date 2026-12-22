'use client';

import React, { ReactNode } from 'react';

export interface TabItem {
  id: string;
  label: ReactNode;
  badge?: string | number;
  disabled?: boolean;
}

export interface TabsProps {
  tabs: TabItem[];
  activeTab: string;
  onChange: (tabId: string) => void;
  variant?: 'underline' | 'pills';
  className?: string;
}

export function Tabs({
  tabs,
  activeTab,
  onChange,
  variant = 'underline',
  className = '',
}: TabsProps) {
  if (variant === 'pills') {
    return (
      <div className={`inline-flex p-1 bg-slate-100 rounded-2xl gap-1 select-none ${className}`}>
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              disabled={tab.disabled}
              onClick={() => onChange(tab.id)}
              className={`
                inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all duration-150
                ${isActive 
                  ? 'bg-white text-brandText-primary shadow-sm' 
                  : 'text-slate-500 hover:text-brandText-primary hover:bg-white/50'
                }
                ${tab.disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}
              `}
            >
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${isActive ? 'bg-primary text-white' : 'bg-slate-200 text-slate-600'}`}>
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className={`border-b border-brandBorder flex gap-6 select-none overflow-x-auto ${className}`}>
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            disabled={tab.disabled}
            onClick={() => onChange(tab.id)}
            className={`
              inline-flex items-center gap-2 py-3 px-1 text-xs sm:text-sm font-bold border-b-2 transition-all duration-150 whitespace-nowrap -mb-px
              ${isActive 
                ? 'border-primary text-primary' 
                : 'border-transparent text-slate-500 hover:text-brandText-primary hover:border-slate-300'
              }
              ${tab.disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}
            `}
          >
            <span>{tab.label}</span>
            {tab.badge !== undefined && (
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${isActive ? 'bg-softblue-100 text-primary' : 'bg-slate-100 text-slate-600'}`}>
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
