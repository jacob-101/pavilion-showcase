import React from 'react';
import { AgentTimeCard } from './AgentTimeCard';
import { IntegrationCarousel } from './IntegrationCarousel';
import { SalesDashboardCard } from './SalesDashboardCard';
import { SyncHubCard } from './SyncHubCard';
import { TaskProgressPill } from './TaskProgressPill';
import { UsageCreditsCard } from './UsageCreditsCard';
import './agent-ops.css';

export interface AgentOpsShowcaseProps {
  autoAnimate?: boolean;
}

export const AgentOpsShowcase: React.FC<AgentOpsShowcaseProps> = ({ autoAnimate = true }) => (
  <main className="ao-stage" aria-label="Agent Ops — dark SaaS widgets">
    <div className="ao-tile ao-span-7">
      <SalesDashboardCard autoAnimate={autoAnimate} />
    </div>
    <div className="ao-tile ao-tile--snug ao-span-5">
      <UsageCreditsCard autoAnimate={autoAnimate} />
    </div>

    <div className="ao-tile ao-tile--bleed ao-span-6">
      <IntegrationCarousel autoAnimate={autoAnimate} />
    </div>
    <div className="ao-tile ao-tile--bleed ao-span-6">
      <SyncHubCard autoAnimate={autoAnimate} />
    </div>

    <div className="ao-tile ao-span-6">
      <AgentTimeCard autoAnimate={autoAnimate} />
    </div>
    <div className="ao-tile ao-span-6">
      <TaskProgressPill autoAnimate={autoAnimate} />
    </div>
  </main>
);
