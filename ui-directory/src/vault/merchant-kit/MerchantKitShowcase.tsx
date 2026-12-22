import React from 'react';
import { ProductSwitcher } from './ProductSwitcher';
import { DisputeFlow } from './DisputeFlow';
import { ProtectionFeatures } from './FeatureCards';
import { ProcessingSteps } from './ProcessingSteps';
import './merchant-kit.css';

export const MerchantKitShowcase: React.FC<{ autoAnimate?: boolean }> = ({ autoAnimate = true }) => (
  <div className="mk-stage">
    <div className="mk-panel mk-panel--hero">
      <ProductSwitcher autoPlay={autoAnimate} />
    </div>
    <div className="mk-panel mk-panel--peach">
      <DisputeFlow playing={autoAnimate} />
    </div>
    <div className="mk-panel mk-panel--peach mk-panel--pad">
      <ProtectionFeatures />
    </div>
    <div className="mk-panel">
      <ProcessingSteps />
    </div>
  </div>
);
