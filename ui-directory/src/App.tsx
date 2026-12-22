import React, { useEffect, useState } from 'react';
import {
  AirportExpressCard,
  AltitudeCard,
  BaggageCard,
  BoardingPassCard,
  FlightTrackerCard,
  HeadingCompassCard,
  RoamingEsimCard,
  SeatSelectorCard,
  WorldClockCard,
} from './components';
import { AgentStatePill, AgentStatesShowcase } from './vault/agent-states';
import {
  PromisesToPayCard,
  QuickActionsShowcase,
} from './vault/quick-actions';
import {
  AudioStudioShowcase,
  DrumPadsCard,
  KeyboardCard,
  LoopEditorCard,
  MixerCard,
  OutputCard,
  SpectrumCard,
  StereoFieldCard,
  TempoDialCard,
  VinylPlayerCard,
} from './vault/audio-studio';
import {
  AlarmCard,
  ClimateCard,
  DailyLifeShowcase,
  FrontDoorCard,
  HydrationCard,
  MessagesCard,
  NowPlayingCard,
  PourOverCard,
  RemindersCard,
  StepsCard,
  ToWorkCard,
  WalletCard,
  WeatherCard,
} from './vault/daily-life';
import {
  CourierCard,
  FastChargeCard,
  FocusModeCard,
  FocusTimerCard,
  MicroPhysicsShowcase,
  ReadingStreakCard,
  ReleaseDeployCard,
  RenderingCard,
  SprintChecklistCard,
  StudioMixCard,
  StudioTempCard,
  TapAndPayCard,
  VoiceAiCard,
} from './vault/micro-physics';
import {
  CookiePreferencesCard,
  FmTunerDial,
  PipAndTunerShowcase,
} from './vault/pip-and-tuner';
import {
  AgentOpsShowcase,
  AgentTimeCard,
  IntegrationCarousel,
  SalesDashboardCard,
  SyncHubCard,
  TaskProgressPill,
  UsageCreditsCard,
} from './vault/agent-ops';
import { SkyFlyApp, SkyFlyShowcase } from './vault/skyfly';
import {
  ConnectCard,
  DisputeFlow,
  MerchantKitShowcase,
  MonitorCard,
  PreventionCard,
  ProcessingSteps,
  ProductSwitcher,
} from './vault/merchant-kit';

type ViewMode = 'showcase' | 'components';

type CollectionId =
  | 'flight-bento'
  | 'agent-states'
  | 'quick-actions'
  | 'audio-studio'
  | 'daily-life'
  | 'micro-physics'
  | 'pip-and-tuner'
  | 'agent-ops'
  | 'skyfly'
  | 'merchant-kit';

interface CollectionDef {
  id: CollectionId;
  num: string;
  label: string;
  subtitle: string;
  dark: boolean;
  sourceDir: string;
}

const COLLECTIONS: CollectionDef[] = [
  {
    id: 'flight-bento',
    num: '01',
    label: 'Flight Bento',
    subtitle: '9 COMPONENTS · HKG → HND',
    dark: false,
    sourceDir: 'src/components/',
  },
  {
    id: 'agent-states',
    num: '02',
    label: 'Agent States',
    subtitle: '8 LED MATRIX STATUS PILLS',
    dark: true,
    sourceDir: 'src/vault/agent-states/',
  },
  {
    id: 'quick-actions',
    num: '03',
    label: 'Quick Actions',
    subtitle: 'MORPH OVERLAY + PROMISES CARD',
    dark: false,
    sourceDir: 'src/vault/quick-actions/',
  },
  {
    id: 'audio-studio',
    num: '04',
    label: 'Audio Studio',
    subtitle: '9 DARK DAW WIDGETS · SOFT SIGNAL',
    dark: true,
    sourceDir: 'src/vault/audio-studio/',
  },
  {
    id: 'daily-life',
    num: '05',
    label: 'Daily Life',
    subtitle: '12 WARM VERMILION WIDGETS',
    dark: false,
    sourceDir: 'src/vault/daily-life/',
  },
  {
    id: 'micro-physics',
    num: '06',
    label: 'Micro Physics',
    subtitle: '12 SPRING-PHYSICS WIDGETS',
    dark: false,
    sourceDir: 'src/vault/micro-physics/',
  },
  {
    id: 'pip-and-tuner',
    num: '07',
    label: 'Pip & FM Tuner',
    subtitle: 'FROG COOKIES + INERTIA FM DIAL',
    dark: false,
    sourceDir: 'src/vault/pip-and-tuner/',
  },
  {
    id: 'agent-ops',
    num: '08',
    label: 'Agent Ops',
    subtitle: '6 DARK SAAS WIDGETS · AGENTS + DATA',
    dark: true,
    sourceDir: 'src/vault/agent-ops/',
  },
  {
    id: 'skyfly',
    num: '09',
    label: 'SkyFly',
    subtitle: 'FLIGHT APP · 3 LIVE SCREENS',
    dark: false,
    sourceDir: 'src/vault/skyfly/',
  },
  {
    id: 'merchant-kit',
    num: '10',
    label: 'Merchant Kit',
    subtitle: '6 LIGHT FINTECH SECTIONS · PAYMENTS + DISPUTES',
    dark: false,
    sourceDir: 'src/vault/merchant-kit/',
  },
];

const DEMO_SEAT_SEQUENCE = ['12A', '12E', '11C', '13F'] as const;

function getInitialCollection(): CollectionId {
  if (typeof window === 'undefined') return 'flight-bento';
  const param = new URLSearchParams(window.location.search).get('ui');
  if (COLLECTIONS.some((c) => c.id === param)) {
    return param as CollectionId;
  }
  return 'flight-bento';
}

interface RefItem {
  name: string;
  path: string;
  desc: string;
  code: string;
  wide?: boolean;
  node: React.ReactNode;
}

export const App: React.FC = () => {
  const [collectionId, setCollectionId] = useState<CollectionId>(getInitialCollection);
  const [viewMode, setViewMode] = useState<ViewMode>('showcase');
  const [liveDemo, setLiveDemo] = useState(true);
  const [selectedSeat, setSelectedSeat] = useState<string>('12A');
  const [roamingEnabled, setRoamingEnabled] = useState<boolean>(true);
  const [manualOverride, setManualOverride] = useState(false);

  const activeCollection = COLLECTIONS.find((c) => c.id === collectionId) ?? COLLECTIONS[0];

  const handleSelectCollection = (id: CollectionId) => {
    setCollectionId(id);
    const url = new URL(window.location.href);
    url.searchParams.set('ui', id);
    window.history.replaceState(null, '', url.toString());
  };

  useEffect(() => {
    if (!liveDemo || manualOverride) return;
    let seatIdx = 0;
    const seatTimer = window.setInterval(() => {
      seatIdx = (seatIdx + 1) % DEMO_SEAT_SEQUENCE.length;
      setSelectedSeat(DEMO_SEAT_SEQUENCE[seatIdx]);
    }, 3000);

    let offTimeout = 0;
    const roamingTimer = window.setInterval(() => {
      setRoamingEnabled(false);
      offTimeout = window.setTimeout(() => setRoamingEnabled(true), 1600);
    }, 6000);

    return () => {
      window.clearInterval(seatTimer);
      window.clearInterval(roamingTimer);
      window.clearTimeout(offTimeout);
    };
  }, [liveDemo, manualOverride]);

  const handleSeatClick = (seat: string) => {
    setManualOverride(true);
    setSelectedSeat(seat);
  };

  const handleRoamingToggle = (next: boolean) => {
    setManualOverride(true);
    setRoamingEnabled(next);
  };

  const renderComponentRefs = (): RefItem[] => {
    switch (collectionId) {
      case 'flight-bento':
        return [
          {
            name: 'FlightTrackerCard',
            path: 'src/components/FlightTrackerCard.tsx',
            desc: 'Cobalt 2-col flight tracker with halftone dotted East Asia globe, curved arc, flying aircraft, and live countdown.',
            code: `<FlightTrackerCard flightNumber="GM 208" origin="HKG" destination="HND" autoAnimate />`,
            wide: true,
            node: <FlightTrackerCard autoAnimate={liveDemo} />,
          },
          {
            name: 'WorldClockCard',
            path: 'src/components/WorldClockCard.tsx',
            desc: 'Swiss analog + digital clock with sweeping cobalt second hand and fading periwinkle sweep arc.',
            code: `<WorldClockCard city="TOKYO" offsetLabel="+1 HR" hour={10} minute={7} autoAnimate />`,
            node: <WorldClockCard autoAnimate={liveDemo} />,
          },
          {
            name: 'SeatSelectorCard',
            path: 'src/components/SeatSelectorCard.tsx',
            desc: 'Interactive golden 3×6 cabin grid synced live with BoardingPassCard.',
            code: `<SeatSelectorCard selectedSeat="${selectedSeat}" onSelectSeat={setSeat} />`,
            node: <SeatSelectorCard selectedSeat={selectedSeat} onSelectSeat={handleSeatClick} />,
          },
          {
            name: 'AltitudeCard',
            path: 'src/components/AltitudeCard.tsx',
            desc: 'Dark telemetry spline chart with blue gradient fill and pulsing golden sonar marker.',
            code: `<AltitudeCard autoAnimate unit="ft" />`,
            node: <AltitudeCard autoAnimate={liveDemo} />,
          },
          {
            name: 'BaggageCard',
            path: 'src/components/BaggageCard.tsx',
            desc: 'Rolling ribbed suitcase with angled golden HND tag, suspension tilt, and moving conveyor belt.',
            code: `<BaggageCard bagIndex={1} totalBags={2} beltLabel="Belt 06" tagCode="HND" />`,
            node: <BaggageCard autoAnimate={liveDemo} />,
          },
          {
            name: 'HeadingCompassCard',
            path: 'src/components/HeadingCompassCard.tsx',
            desc: 'Royal-blue 72-tick compass dial with tracking golden sector arc and faceted 3D needle.',
            code: `<HeadingCompassCard autoAnimate />`,
            node: <HeadingCompassCard autoAnimate={liveDemo} />,
          },
          {
            name: 'AirportExpressCard',
            path: 'src/components/AirportExpressCard.tsx',
            desc: 'Stylized Haneda → Shinagawa vector city map with tangent-tracking puck and live ETA pill.',
            code: `<AirportExpressCard lineName="Airport Express" originLabel="Haneda" destinationLabel="Shinagawa" />`,
            wide: true,
            node: <AirportExpressCard autoAnimate={liveDemo} />,
          },
          {
            name: 'BoardingPassCard',
            path: 'src/components/BoardingPassCard.tsx',
            desc: 'Die-cut notched ticket with animated mini-plane, live seat sync, and glowing blue barcode scanner.',
            code: `<BoardingPassCard flightNumber="GM 208" gate="24" seat="${selectedSeat}" zone="03" />`,
            wide: true,
            node: <BoardingPassCard seat={selectedSeat} autoAnimate={liveDemo} />,
          },
          {
            name: 'RoamingEsimCard',
            path: 'src/components/RoamingEsimCard.tsx',
            desc: 'Obsidian 5G roaming card with 5-arc wave energy pulse and clickable Travel eSIM switch.',
            code: `<RoamingEsimCard enabled={${roamingEnabled}} onToggle={setEnabled} />`,
            node: (
              <RoamingEsimCard
                enabled={roamingEnabled}
                onToggle={handleRoamingToggle}
                autoAnimate={liveDemo}
              />
            ),
          },
        ];

      case 'agent-states':
        return (
          [
            'listening',
            'searching',
            'thinking',
            'writing',
            'coding',
            'uploading',
            'syncing',
            'done',
          ] as const
        ).map((st) => ({
          name: `AgentStatePill (${st})`,
          path: 'src/vault/agent-states/AgentStatePill.tsx',
          desc: `Reusable dark glass capsule with animated 9×9 LED dot-matrix micro-light rhythm for the "${st}" state.`,
          code: `<AgentStatePill state="${st}" autoAnimate />`,
          node: <AgentStatePill state={st} autoAnimate={liveDemo} />,
        }));

      case 'quick-actions':
        return [
          {
            name: 'QuickActionsShowcase / QuickActionsOverlay',
            path: 'src/vault/quick-actions/QuickActionsOverlay.tsx',
            desc: 'Click the + button to trigger the frosted blur backdrop, rotating × close button, and 4 spring-animated Quick Action tiles.',
            code: `<QuickActionsOverlay open={open} onClose={() => setOpen(false)} />`,
            wide: true,
            node: <QuickActionsShowcase autoAnimate={liveDemo} />,
          },
          {
            name: 'PromisesToPayCard',
            path: 'src/vault/quick-actions/PromisesToPayCard.tsx',
            desc: 'Clean fintech KPI card with 14-dot status strip (kept, due today, upcoming).',
            code: `<PromisesToPayCard amount="$96.3k" customersCount={14} kept={9} dueToday={2} upcoming={3} />`,
            wide: true,
            node: <PromisesToPayCard />,
          },
        ];

      case 'audio-studio':
        return [
          {
            name: 'VinylPlayerCard',
            path: 'src/vault/audio-studio/AudioStudioCardsTop.tsx',
            desc: 'Spinning grooved vinyl record with coral-to-violet center label, scrubber, heart, and play/pause.',
            code: `<VinylPlayerCard title="Soft Signal" subtitle="Studio Session / 01" />`,
            wide: true,
            node: <VinylPlayerCard autoAnimate={liveDemo} />,
          },
          {
            name: 'SpectrumCard',
            path: 'src/vault/audio-studio/AudioStudioCardsTop.tsx',
            desc: '16×11 LED audio spectrum analyzer with lavender-to-coral gradient and glowing white peak caps.',
            code: `<SpectrumCard autoAnimate />`,
            node: <SpectrumCard autoAnimate={liveDemo} />,
          },
          {
            name: 'TempoDialCard',
            path: 'src/vault/audio-studio/AudioStudioCardsTop.tsx',
            desc: 'Interactive Tap Tempo circular tick dial (click repeatedly to change BPM).',
            code: `<TempoDialCard initialBpm={120} />`,
            node: <TempoDialCard autoAnimate={liveDemo} />,
          },
          {
            name: 'DrumPadsCard',
            path: 'src/vault/audio-studio/AudioStudioCardsTop.tsx',
            desc: '3×3 glowing MPC drum pad matrix in coral and lavender.',
            code: `<DrumPadsCard bank="A1" autoAnimate />`,
            node: <DrumPadsCard autoAnimate={liveDemo} />,
          },
          {
            name: 'MixerCard',
            path: 'src/vault/audio-studio/AudioStudioCardsTop.tsx',
            desc: '5-channel interactive fader mixer (K S H B V) with lit levels and sculpted fader caps.',
            code: `<MixerCard gainLabel="-3 dB" />`,
            node: <MixerCard autoAnimate={liveDemo} />,
          },
          {
            name: 'StereoFieldCard',
            path: 'src/vault/audio-studio/AudioStudioCardsBottom.tsx',
            desc: '3D rotating orbital wireframe stereo field visualizer.',
            code: `<StereoFieldCard modeLabel="Orbit" />`,
            node: <StereoFieldCard autoAnimate={liveDemo} />,
          },
          {
            name: 'LoopEditorCard',
            path: 'src/vault/audio-studio/AudioStudioCardsBottom.tsx',
            desc: '70-bar waveform editor with loop range brackets, sweeping playhead, and live timecode.',
            code: `<LoopEditorCard barsLabel="2 BARS" />`,
            wide: true,
            node: <LoopEditorCard autoAnimate={liveDemo} />,
          },
          {
            name: 'KeyboardCard',
            path: 'src/vault/audio-studio/AudioStudioCardsBottom.tsx',
            desc: 'Playable C Major piano keyboard with animated coral/pink/lavender chord highlights.',
            code: `<KeyboardCard scaleLabel="C MAJOR" />`,
            wide: true,
            node: <KeyboardCard autoAnimate={liveDemo} />,
          },
          {
            name: 'OutputCard',
            path: 'src/vault/audio-studio/AudioStudioCardsBottom.tsx',
            desc: 'L/R stereo LED VU meters + clickable coral-to-lavender master volume pill.',
            code: `<OutputCard dbLabel="-6 dB" />`,
            node: <OutputCard autoAnimate={liveDemo} />,
          },
        ];

      case 'daily-life':
        return [
          { name: 'AlarmCard', path: 'src/vault/daily-life/DailyLifeCardsFirst.tsx', desc: '07:30 Good morning alarm with interactive vermilion slide-to-stop pill.', code: `<AlarmCard autoAnimate />`, node: <AlarmCard autoAnimate={liveDemo} /> },
          { name: 'WeatherCard', path: 'src/vault/daily-life/DailyLifeCardsFirst.tsx', desc: '23° Clear card with animated sun traveling along the daylight arc.', code: `<WeatherCard autoAnimate />`, node: <WeatherCard autoAnimate={liveDemo} /> },
          { name: 'PourOverCard', path: 'src/vault/daily-life/DailyLifeCardsFirst.tsx', desc: 'Steaming pour-over cup filling smoothly with sloshing orange brew.', code: `<PourOverCard autoAnimate />`, node: <PourOverCard autoAnimate={liveDemo} /> },
          { name: 'ToWorkCard', path: 'src/vault/daily-life/DailyLifeCardsFirst.tsx', desc: 'Line 3 live metro capsule gliding between Home and Studio.', code: `<ToWorkCard autoAnimate />`, node: <ToWorkCard autoAnimate={liveDemo} /> },
          { name: 'NowPlayingCard', path: 'src/vault/daily-life/DailyLifeCardsFirst.tsx', desc: 'Spinning Day Trip vinyl card with mini orange equalizer.', code: `<NowPlayingCard autoAnimate />`, node: <NowPlayingCard autoAnimate={liveDemo} /> },
          { name: 'StepsCard', path: 'src/vault/daily-life/DailyLifeCardsFirst.tsx', desc: 'Daily step counter with 14-bar coral-to-vermilion activity chart.', code: `<StepsCard autoAnimate />`, node: <StepsCard autoAnimate={liveDemo} /> },
          { name: 'ClimateCard', path: 'src/vault/daily-life/DailyLifeCardsSecond.tsx', desc: 'Circular 44-tick rotary Cabin thermostat dial.', code: `<ClimateCard autoAnimate />`, node: <ClimateCard autoAnimate={liveDemo} /> },
          { name: 'MessagesCard', path: 'src/vault/daily-life/DailyLifeCardsSecond.tsx', desc: 'Animated Mia chat preview with orange outgoing bubble & typing pill.', code: `<MessagesCard autoAnimate />`, node: <MessagesCard autoAnimate={liveDemo} /> },
          { name: 'HydrationCard', path: 'src/vault/daily-life/DailyLifeCardsSecond.tsx', desc: 'Dual-wave sloshing orange liquid hydration tracker + falling drop.', code: `<HydrationCard autoAnimate />`, node: <HydrationCard autoAnimate={liveDemo} /> },
          { name: 'WalletCard', path: 'src/vault/daily-life/DailyLifeCardsSecond.tsx', desc: 'Interactive fanning Metro City Pass contactless card stack.', code: `<WalletCard autoAnimate />`, node: <WalletCard autoAnimate={liveDemo} /> },
          { name: 'RemindersCard', path: 'src/vault/daily-life/DailyLifeCardsSecond.tsx', desc: 'Interactive checklist with glowing orange checkmarks and bottom progress bar.', code: `<RemindersCard autoAnimate />`, node: <RemindersCard autoAnimate={liveDemo} /> },
          { name: 'FrontDoorCard', path: 'src/vault/daily-life/DailyLifeCardsSecond.tsx', desc: 'Interactive Auto-lock smart door padlock slider.', code: `<FrontDoorCard autoAnimate />`, node: <FrontDoorCard autoAnimate={liveDemo} /> },
        ];

      case 'micro-physics':
        return [
          { name: 'FocusTimerCard', path: 'src/vault/micro-physics/MicroPhysicsFirst.tsx', desc: 'Deep work sprint countdown with pulsing 12-bar vertical rhythm.', code: `<FocusTimerCard autoAnimate />`, node: <FocusTimerCard autoAnimate={liveDemo} /> },
          { name: 'TapAndPayCard', path: 'src/vault/micro-physics/MicroPhysicsFirst.tsx', desc: '$48.00 Tap & Pay widget morphing from Slide to pay into dark ✓ Paid.', code: `<TapAndPayCard autoAnimate />`, node: <TapAndPayCard autoAnimate={liveDemo} /> },
          { name: 'VoiceAiCard', path: 'src/vault/micro-physics/MicroPhysicsFirst.tsx', desc: 'Live Voice AI orb with orbiting white pearl nodes.', code: `<VoiceAiCard autoAnimate />`, node: <VoiceAiCard autoAnimate={liveDemo} /> },
          { name: 'ReadingStreakCard', path: 'src/vault/micro-physics/MicroPhysicsFirst.tsx', desc: '18-day reading streak with 7×3 dot habit matrix.', code: `<ReadingStreakCard autoAnimate />`, node: <ReadingStreakCard autoAnimate={liveDemo} /> },
          { name: 'StudioMixCard', path: 'src/vault/micro-physics/MicroPhysicsFirst.tsx', desc: '5-bar Analog Warmth meter with glowing orange levels and crisp top caps.', code: `<StudioMixCard autoAnimate />`, node: <StudioMixCard autoAnimate={liveDemo} /> },
          { name: 'CourierCard', path: 'src/vault/micro-physics/MicroPhysicsFirst.tsx', desc: 'Courier #204 live progress track from Cafe to Studio.', code: `<CourierCard autoAnimate />`, node: <CourierCard autoAnimate={liveDemo} /> },
          { name: 'StudioTempCard', path: 'src/vault/micro-physics/MicroPhysicsSecond.tsx', desc: 'Studio Temp card switching Cooling/Warming badge with side tick ruler.', code: `<StudioTempCard autoAnimate />`, node: <StudioTempCard autoAnimate={liveDemo} /> },
          { name: 'ReleaseDeployCard', path: 'src/vault/micro-physics/MicroPhysicsSecond.tsx', desc: 'Release v2.4 deploy button morphing Ship now → spinner → ✓ Live.', code: `<ReleaseDeployCard autoAnimate />`, node: <ReleaseDeployCard autoAnimate={liveDemo} /> },
          { name: 'FastChargeCard', path: 'src/vault/micro-physics/MicroPhysicsSecond.tsx', desc: '65W Fast Charge battery meter with glowing orange fill trough.', code: `<FastChargeCard autoAnimate />`, node: <FastChargeCard autoAnimate={liveDemo} /> },
          { name: 'SprintChecklistCard', path: 'src/vault/micro-physics/MicroPhysicsSecond.tsx', desc: 'Dark interactive Sprint checklist with live bottom progress bar.', code: `<SprintChecklistCard autoAnimate />`, node: <SprintChecklistCard autoAnimate={liveDemo} /> },
          { name: 'RenderingCard', path: 'src/vault/micro-physics/MicroPhysicsSecond.tsx', desc: 'Cut_04.mp4 render card with 10 bouncing vertical progress blocks.', code: `<RenderingCard autoAnimate />`, node: <RenderingCard autoAnimate={liveDemo} /> },
          { name: 'FocusModeCard', path: 'src/vault/micro-physics/MicroPhysicsSecond.tsx', desc: 'Giant tactile Do Not Disturb pill toggle switch.', code: `<FocusModeCard autoAnimate />`, node: <FocusModeCard autoAnimate={liveDemo} /> },
        ];

      case 'pip-and-tuner':
        return [
          {
            name: 'CookiePreferencesCard',
            path: 'src/vault/pip-and-tuner/CookiePreferencesCard.tsx',
            desc: 'Playful cookie modal featuring Pip the frog on a lily pad with 4 mood states (sleeping, waking, smiling, and a spring-dropping ruby crown at 3/3 cookies).',
            code: `<CookiePreferencesCard autoAnimate />`,
            wide: true,
            node: <CookiePreferencesCard autoAnimate={liveDemo} />,
          },
          {
            name: 'FmTunerDial',
            path: 'src/vault/pip-and-tuner/FmTunerDial.tsx',
            desc: 'Physics-driven FM ruler dial — drag, fling, or scroll the tapered tick tape to coast with inertia, tilt the vermilion needle with velocity, and lock onto preset stations.',
            code: `<FmTunerDial initialFreq={94.7} autoAnimate />`,
            wide: true,
            node: <FmTunerDial autoAnimate={liveDemo} />,
          },
        ];

      case 'skyfly':
        return [
          {
            name: 'SkyFlyApp · Onboarding',
            path: 'src/vault/skyfly/OnboardingScreen.tsx',
            desc: 'Sunset sky with canvas-painted parallax clouds, a floating airliner and a line-by-line headline. Drag the orange handle past 80% and the plane takes off into Home. Skip and Login go straight there.',
            code: `<SkyFlyApp initialScreen="onboarding" autoAnimate />`,
            node: <SkyFlyApp initialScreen="onboarding" autoAnimate={liveDemo} />,
          },
          {
            name: 'SkyFlyApp · Home',
            path: 'src/vault/skyfly/HomeScreen.tsx',
            desc: 'Typewriter AI bar with voice input, sliding category pill with crossfading search card, swap spin, date and passenger popovers, a searching state, a live Today’s Flight card and an orange tab-bar pill.',
            code: `<SkyFlyApp initialScreen="home" autoAnimate />`,
            node: <SkyFlyApp initialScreen="home" autoAnimate={liveDemo} />,
          },
          {
            name: 'SkyFlyApp · Details',
            path: 'src/vault/skyfly/DetailsScreen.tsx',
            desc: 'A 192° gauge draws in while the time counts down to 1h 19m, then tracks the live flight. Ticket with copy buttons, Change Date and Cancel sheets with Undo, a ⋮ menu and a vouchers carousel.',
            code: `<SkyFlyApp initialScreen="details" autoAnimate />`,
            node: <SkyFlyApp initialScreen="details" autoAnimate={liveDemo} />,
          },
        ];

      case 'merchant-kit':
        return [
          {
            name: 'ProductSwitcher',
            path: 'src/vault/merchant-kit/ProductSwitcher.tsx',
            desc: 'Checkout / Pay / Shield product hero: magnifying app dock with autoplay progress (pauses on hover), blur-staggered copy swap, color-wash crossfade, and a live visual per product: 3D shield with alert burst, tilting card with orbiting rails, dashboard with counting KPIs and order toasts.',
            code: `<ProductSwitcher initial="shield" autoPlay intervalMs={6000} />`,
            wide: true,
            node: <ProductSwitcher autoPlay={liveDemo} />,
          },
          {
            name: 'DisputeFlow',
            path: 'src/vault/merchant-kit/DisputeFlow.tsx',
            desc: 'Chargeback interception story: the customer files a dispute, the bank verifies, the shield core absorbs it with ripples, and "Dispute Blocked" lands before the processor. Click the customer to replay.',
            code: `<DisputeFlow title={['One dispute can', 'cost you thousands.']} />`,
            wide: true,
            node: <DisputeFlow playing={liveDemo} />,
          },
          {
            name: 'ConnectCard',
            path: 'src/vault/merchant-kit/FeatureCards.tsx',
            desc: 'Payment-rail tiles wired with dashed lines; packets travel each rail into the hub and tiles lift on hover.',
            code: `<ConnectCard />`,
            node: <ConnectCard />,
          },
          {
            name: 'MonitorCard',
            path: 'src/vault/merchant-kit/FeatureCards.tsx',
            desc: 'Radar sweep over concentric rings; each red blip pushes a new "Chargeback Detected!" alert up the ticker.',
            code: `<MonitorCard intervalMs={2400} />`,
            node: <MonitorCard />,
          },
          {
            name: 'PreventionCard',
            path: 'src/vault/merchant-kit/FeatureCards.tsx',
            desc: 'Dispute alert → processing refund with flowing dots and a red progress bar → green "Chargeback Prevented · Refunded", on a loop.',
            code: `<PreventionCard amount="$50.00" />`,
            node: <PreventionCard playing={liveDemo} />,
          },
          {
            name: 'ProcessingSteps',
            path: 'src/vault/merchant-kit/ProcessingSteps.tsx',
            desc: '3-step onboarding: documents fan out and type in, platform cards fan while puzzle pieces snap together, the storefront goes live as a card slides in; dashed connectors fill between steps. Plays on scroll; hover a step to replay it.',
            code: `<ProcessingSteps loop />`,
            wide: true,
            node: <ProcessingSteps />,
          },
        ];
      case 'agent-ops':
        return [
          {
            name: 'SalesDashboardCard',
            path: 'src/vault/agent-ops/SalesDashboardCard.tsx',
            desc: 'Sales overview: KPI tiles drive an area/bar chart with hover tooltip, Week/Month/Quarter ranges with rolling numbers, compare-to-previous line, CSV export, and top products/channels bars.',
            code: `<SalesDashboardCard store="Northwind Store" initialRange="quarter" autoAnimate />`,
            wide: true,
            node: <SalesDashboardCard autoAnimate={liveDemo} />,
          },
          {
            name: 'UsageCreditsCard',
            path: 'src/vault/agent-ops/UsageCreditsCard.tsx',
            desc: 'Credit usage with segmented meter + hover tooltips, per-day bars, seat/storage/project limits, and a red limit-reached state with Add credits.',
            code: `<UsageCreditsCard workspace="Acme AI" limit={10000} autoAnimate />`,
            node: <UsageCreditsCard autoAnimate={liveDemo} />,
          },
          {
            name: 'IntegrationCarousel',
            path: 'src/vault/agent-ops/IntegrationCarousel.tsx',
            desc: 'Source pill wired to a wheel of integration pills on a dashed arc; the wheel turns, a light streak fires down the wire and the active pill glows. Click, or scroll to spin.',
            code: `<IntegrationCarousel sourceTitle="Data Analysis" items={integrations} autoAnimate />`,
            wide: true,
            node: <IntegrationCarousel autoAnimate={liveDemo} />,
          },
          {
            name: 'SyncHubCard',
            path: 'src/vault/agent-ops/SyncHubCard.tsx',
            desc: 'Hub-and-spoke sync: comets run from sources into the hub and out to destinations, tiles light on arrival, status flips Syncing… → 6 connected. Click any tile to sync.',
            code: `<SyncHubCard sources={['slack','notion','gmail']} destinations={['hubspot','linear','drive']} />`,
            wide: true,
            node: <SyncHubCard autoAnimate={liveDemo} />,
          },
          {
            name: 'AgentTimeCard',
            path: 'src/vault/agent-ops/AgentTimeCard.tsx',
            desc: 'Weekly agent time split into Working / Tool calls / Waiting on you / Idle as a 60-tick bar with a walking playhead, hover tooltips and linked legend highlighting.',
            code: `<AgentTimeCard title="Support agent this week" segments={segments} autoAnimate />`,
            node: <AgentTimeCard autoAnimate={liveDemo} />,
          },
          {
            name: 'TaskProgressPill',
            path: 'src/vault/agent-ops/TaskProgressPill.tsx',
            desc: 'Agent task pill: 3×3 dot matrix ripples while working, step label blurs in with a shimmer, glowing progress bar, and the dots settle into a done glyph at 100%.',
            code: `<TaskProgressPill title="Q3 revenue report" role="Analyst" steps={steps} autoAnimate />`,
            node: <TaskProgressPill autoAnimate={liveDemo} />,
          },
        ];
    }
  };

  return (
    <div className={`showcase-shell ${activeCollection.dark ? 'is-dark-stage' : ''}`}>
      {/* Top Vault Toolbar */}
      <nav className="showcase-toolbar" aria-label="View controls">
        <div className="toolbar-brand">
          <span className="toolbar-dot" aria-hidden="true" />
          <span className="toolbar-title">UI Vault · {activeCollection.label}</span>
          <span className="toolbar-sub">{activeCollection.subtitle}</span>
        </div>

        <div className="toolbar-controls">
          <div className="segmented-control" role="tablist" aria-label="Layout mode">
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'showcase'}
              className={`segmented-btn ${viewMode === 'showcase' ? 'is-active' : ''}`}
              onClick={() => setViewMode('showcase')}
            >
              Showcase
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'components'}
              className={`segmented-btn ${viewMode === 'components' ? 'is-active' : ''}`}
              onClick={() => setViewMode('components')}
            >
              Components
            </button>
          </div>

          <button
            type="button"
            className={`demo-toggle-btn ${liveDemo ? 'is-live' : ''}`}
            onClick={() => {
              const next = !liveDemo;
              setLiveDemo(next);
              if (next) setManualOverride(false);
            }}
            aria-pressed={liveDemo}
          >
            <span className="demo-indicator" aria-hidden="true" />
            {liveDemo ? 'Live Motion' : 'Paused'}
          </button>
        </div>
      </nav>

      {/* Collection Switcher Pills */}
      <div className="vault-tabs" role="tablist" aria-label="Saved UI collections">
        {COLLECTIONS.map((col) => (
          <button
            key={col.id}
            type="button"
            role="tab"
            aria-selected={collectionId === col.id}
            className={`vault-tab ${collectionId === col.id ? 'is-active' : ''}`}
            onClick={() => handleSelectCollection(col.id)}
          >
            <span className="vault-tab__num">{col.num}</span>
            <span>{col.label}</span>
          </button>
        ))}
      </div>

      {/* Main Content */}
      {viewMode === 'showcase' ? (
        collectionId === 'flight-bento' ? (
          <main className="bento-grid" aria-label="Flight dashboard bento grid">
            <div className="bento-span-2">
              <FlightTrackerCard autoAnimate={liveDemo} />
            </div>
            <div className="bento-span-1">
              <WorldClockCard autoAnimate={liveDemo} />
            </div>

            <div className="bento-span-1">
              <SeatSelectorCard selectedSeat={selectedSeat} onSelectSeat={handleSeatClick} />
            </div>
            <div className="bento-span-1">
              <AltitudeCard autoAnimate={liveDemo} />
            </div>
            <div className="bento-span-1">
              <BaggageCard autoAnimate={liveDemo} />
            </div>

            <div className="bento-span-1">
              <HeadingCompassCard autoAnimate={liveDemo} />
            </div>
            <div className="bento-span-2">
              <AirportExpressCard autoAnimate={liveDemo} />
            </div>

            <div className="bento-span-2">
              <BoardingPassCard seat={selectedSeat} autoAnimate={liveDemo} />
            </div>
            <div className="bento-span-1">
              <RoamingEsimCard
                enabled={roamingEnabled}
                onToggle={handleRoamingToggle}
                autoAnimate={liveDemo}
              />
            </div>
          </main>
        ) : collectionId === 'agent-states' ? (
          <AgentStatesShowcase autoAnimate={liveDemo} />
        ) : collectionId === 'quick-actions' ? (
          <QuickActionsShowcase autoAnimate={liveDemo} />
        ) : collectionId === 'audio-studio' ? (
          <AudioStudioShowcase autoAnimate={liveDemo} />
        ) : collectionId === 'daily-life' ? (
          <DailyLifeShowcase autoAnimate={liveDemo} />
        ) : collectionId === 'micro-physics' ? (
          <MicroPhysicsShowcase autoAnimate={liveDemo} />
        ) : collectionId === 'pip-and-tuner' ? (
          <PipAndTunerShowcase autoAnimate={liveDemo} />
        ) : collectionId === 'merchant-kit' ? (
          <MerchantKitShowcase autoAnimate={liveDemo} />
        ) : collectionId === 'skyfly' ? (
          <SkyFlyShowcase autoAnimate={liveDemo} />
        ) : (
          <AgentOpsShowcase autoAnimate={liveDemo} />
        )
      ) : (
        <main className="gallery-container" aria-label="Individual UI components reference">
          {renderComponentRefs().map((item) => (
            <article key={item.name} className="gallery-card-wrapper">
              <div className="gallery-preview">
                <div className={item.wide ? 'gallery-preview-2col' : 'gallery-preview-1col'}>
                  {item.node}
                </div>
              </div>
              <div className="gallery-meta">
                <span className="gallery-badge">{item.path}</span>
                <h2 className="gallery-name">{item.name}</h2>
                <p className="gallery-desc">{item.desc}</p>
                <pre className="gallery-code">{item.code}</pre>
              </div>
            </article>
          ))}
        </main>
      )}
    </div>
  );
};

export default App;
