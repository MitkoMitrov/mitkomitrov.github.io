import {profile} from './portfolio.mjs';

export const paraskeva = {
  name: 'Paraskeva',
  href: '/paraskeva/',
  summary: 'A trading automation platform for turning incoming signals into custom, stateful execution workflows — with isolated automation instances, persistent recovery and historical replay.',
  demoHref: 'mailto:' + profile.email + '?subject=' + encodeURIComponent('Paraskeva — personalized demo') + '&body=' + encodeURIComponent('Hi Mitko,\n\nI would like to discuss a personalized Paraskeva demo.\n\nMessage source / execution provider:\nRules I want to automate:\nAccount or strategy requirements:\n\nThanks!'),
};

export const capabilities = [
  {number:'01', title:'Connect your signal sources', text:'Interpret incoming messages as structured instructions. The provider is an integration boundary, not the identity of the platform.', icon:'source'},
  {number:'02', title:'Define your own execution rules', text:'Translate your entry, exit and position-management requirements into coordinated, testable actions.', icon:'rules'},
  {number:'03', title:'Manage the full trade lifecycle', text:'Coordinate pending orders, open positions, protection changes and multi-step operations as market conditions and instructions evolve.', icon:'lifecycle'},
  {number:'04', title:'Recover from interruptions', text:'Persist intent and state, reconcile uncertain outcomes against the execution provider, and resume outstanding work without blindly repeating it.', icon:'recovery'},
  {number:'05', title:'Run isolated automation instances', text:'Separate strategy, account configuration, state and ownership. The multi-instance foundation supports provider-specific implementations.', icon:'instances'},
  {number:'06', title:'Replay and investigate decisions', text:'Replay recorded events and historical market data through supported execution logic. Inspect what happened, when and why.', icon:'replay'},
];

export const scenarios = [
  {title:'A conditional management rule', video:{name:'Custom business rules and coordinated actions',slug:'custom-rules',caption:'An illustrative condition triggers cancellation and protection actions; the engine checks their final states.'}, intro:'A customer wants new entries to stop when a configured market condition is met, while existing positions follow a separate protection policy.', steps:[['Receive','Normalize the incoming trade instructions.'],['Evaluate','Check the custom condition against the relevant market evidence.'],['Act','Cancel eligible pending work and apply configured protection changes.'],['Verify','Reconcile confirmed results, including an order that fills during cancellation.']]},
  {title:'An interrupted execution', video:{name:'Recovery and reconciliation after an interruption',slug:'recovery',caption:'Preserved state supports reconciliation after an interruption. Confirmed work is distinguished from uncertain work on hold.'}, intro:'An execution request is sent, but a connection failure interrupts the response. Repeating it immediately could create an unintended second action.', steps:[['Journal','Retain the intended action and its current outcome.'],['Restart','Load durable state and verify account ownership.'],['Reconcile','Compare local intent with observed provider state.'],['Resume','Continue only the outstanding work, or hold uncertain actions for investigation.']]},
  {title:'A historical replay', video:{name:'Historical replay and investigation',slug:'historical-replay',caption:'Recorded events are replayed and compared; a highlighted difference is investigated rather than treated as a successful match.'}, intro:'A customer wants to understand how a rule change would affect the system on an earlier sequence of events.', steps:[['Record','Use a permitted, sanitized event and market-data bundle.'],['Replay','Run supported execution logic against a simulated execution provider.'],['Compare','Check actions, outcomes and differences between versions.'],['Investigate','Inspect evidence and explain gaps; do not equate simulation with guaranteed live results.']]},
];
