import React from 'react';
import './quick-actions.css';

export interface QuickActionItem {
  id: string;
  label: string;
  icon: 'arrow' | 'plan' | 'plus' | 'agent';
}

export interface QuickActionsOverlayProps {
  open: boolean;
  onClose: () => void;
  onSelectAction?: (id: string) => void;
  highlightedId?: string | null;
  actions?: QuickActionItem[];
}

export const DEFAULT_QUICK_ACTIONS: QuickActionItem[] = [
  { id: 'chase', label: 'Chase\noverdue', icon: 'arrow' },
  { id: 'plan', label: 'Offer\na plan', icon: 'plan' },
  { id: 'invoice', label: 'New\ninvoice', icon: 'plus' },
  { id: 'agent', label: 'Ask\nthe agent', icon: 'agent' },
];

const ActionIcon: React.FC<{ kind: QuickActionItem['icon'] }> = ({ kind }) => {
  switch (kind) {
    case 'arrow':
      return (
        <svg viewBox="0 0 24 24" fill="none" className="qa-action-tile__icon" aria-hidden="true">
          <path d="M5 12h14m0 0-5-5m5 5-5 5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'plan':
      return (
        <svg viewBox="0 0 28 24" fill="none" className="qa-action-tile__icon" aria-hidden="true">
          <circle cx="9.5" cy="12" r="5.5" fill="currentColor" />
          <circle cx="18.5" cy="12" r="5.5" fill="currentColor" />
          <circle cx="14" cy="12" r="3.4" fill="#f2f1f2" />
        </svg>
      );
    case 'plus':
      return (
        <svg viewBox="0 0 24 24" fill="none" className="qa-action-tile__icon" aria-hidden="true">
          <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );
    case 'agent':
      return (
        <svg viewBox="0 0 24 24" fill="none" className="qa-action-tile__icon" aria-hidden="true">
          <path
            d="M5 6.5h14v9H9.5L5 19.5V6.5Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
};

export const QuickActionsOverlay: React.FC<QuickActionsOverlayProps> = ({
  open,
  onClose,
  onSelectAction,
  highlightedId = null,
  actions = DEFAULT_QUICK_ACTIONS,
}) => {
  return (
    <div className={`qa-overlay ${open ? 'is-open' : ''}`} aria-hidden={!open}>
      <button
        type="button"
        className="qa-close-btn"
        onClick={onClose}
        aria-label="Close quick actions"
      >
        ×
      </button>

      <div className="qa-actions-grid" role="menu" aria-label="Quick actions">
        {actions.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            role="menuitem"
            className={`qa-action-tile ${highlightedId === item.id ? 'is-highlighted' : ''}`}
            style={{ transitionDelay: open ? `${idx * 45}ms` : '0ms' }}
            onClick={() => {
              onSelectAction?.(item.id);
              onClose();
            }}
          >
            <ActionIcon kind={item.icon} />
            <span className="qa-action-tile__label">{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};
