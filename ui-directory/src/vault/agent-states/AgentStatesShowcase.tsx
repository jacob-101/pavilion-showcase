import React from 'react';
import { AGENT_STATE_CONFIG, AgentStatePill, AgentStateType } from './AgentStatePill';

export interface AgentStatesShowcaseProps {
  autoAnimate?: boolean;
}

const ORDERED_STATES: AgentStateType[] = [
  'listening',
  'searching',
  'thinking',
  'writing',
  'coding',
  'uploading',
  'syncing',
  'done',
];

export const AgentStatesShowcase: React.FC<AgentStatesShowcaseProps> = ({ autoAnimate = true }) => {
  return (
    <section className="agent-stage" aria-label="Agent states — 8 status indicators">
      <header className="agent-stage__header">
        <div>
          <h1 className="agent-stage__title">Agent states</h1>
          <p className="agent-stage__sub">8 STATUS INDICATORS</p>
        </div>
        <div className="agent-stage__legend" aria-hidden="true">
          {ORDERED_STATES.map((s) => {
            const [r, g, b] = AGENT_STATE_CONFIG[s].rgb;
            return (
              <span
                key={s}
                className="agent-stage__legend-dot"
                style={{ backgroundColor: `rgb(${r}, ${g}, ${b})` }}
              />
            );
          })}
        </div>
      </header>

      <div className="agent-stage__grid">
        {ORDERED_STATES.map((state) => (
          <AgentStatePill key={state} state={state} autoAnimate={autoAnimate} />
        ))}
      </div>

      <footer className="agent-stage__footer">
        <span>UI MOMENTS</span>
        <span>@GUANMO_AI</span>
      </footer>
    </section>
  );
};
