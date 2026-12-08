export interface SdgGoalMeta {
  number: number;
  title: string;
  shortTitle: string;
  defaultTarget: string;
  focus: string;
  accentHex: string;
}

export const SDG_GOALS: SdgGoalMeta[] = [
  { number: 1, title: 'No Poverty', shortTitle: 'No Poverty', defaultTarget: 'Target 1.4', focus: 'Equal access to economic resources and basic services', accentHex: '#991B1B' },
  { number: 2, title: 'Zero Hunger', shortTitle: 'Zero Hunger', defaultTarget: 'Target 2.3', focus: 'Resilient agricultural productivity and food preservation', accentHex: '#A16207' },
  { number: 3, title: 'Good Health and Well-Being', shortTitle: 'Good Health', defaultTarget: 'Target 3.9', focus: 'Clean air, safe water, and environmental health', accentHex: '#15803D' },
  { number: 4, title: 'Quality Education', shortTitle: 'Quality Education', defaultTarget: 'Target 4.7', focus: 'Education for sustainable development and civic literacy', accentHex: '#9F1239' },
  { number: 5, title: 'Gender Equality', shortTitle: 'Gender Equality', defaultTarget: 'Target 5.5', focus: 'Equal participation in environmental and civic leadership', accentHex: '#C2410C' },
  { number: 6, title: 'Clean Water and Sanitation', shortTitle: 'Clean Water', defaultTarget: 'Target 6.6', focus: 'Watershed restoration and equitable water stewardship', accentHex: '#0369A1' },
  { number: 7, title: 'Affordable and Clean Energy', shortTitle: 'Clean Energy', defaultTarget: 'Target 7.2', focus: 'Renewable grid integration and energy efficiency', accentHex: '#B45309' },
  { number: 8, title: 'Decent Work and Economic Growth', shortTitle: 'Decent Work', defaultTarget: 'Target 8.4', focus: 'Resource-efficient growth and green livelihoods', accentHex: '#881337' },
  { number: 9, title: 'Industry, Innovation and Infrastructure', shortTitle: 'Clean Industry', defaultTarget: 'Target 9.4', focus: 'Low-carbon industrial retrofits and resilient transit', accentHex: '#9A3412' },
  { number: 10, title: 'Reduced Inequalities', shortTitle: 'Reduced Inequalities', defaultTarget: 'Target 10.2', focus: 'Inclusive civic access across urban and rural regions', accentHex: '#9D174D' },
  { number: 11, title: 'Sustainable Cities and Communities', shortTitle: 'Sustainable Cities', defaultTarget: 'Target 11.6', focus: 'Low-carbon architecture, transit, and civic commons', accentHex: '#B45309' },
  { number: 12, title: 'Responsible Consumption and Production', shortTitle: 'Circularity', defaultTarget: 'Target 12.5', focus: 'Waste reduction, repair economies, and lifecycle reuse', accentHex: '#854D0E' },
  { number: 13, title: 'Climate Action', shortTitle: 'Climate Action', defaultTarget: 'Target 13.2', focus: 'Carbon budgeting, mitigation, and adaptation policy', accentHex: '#14532D' },
  { number: 14, title: 'Life Below Water', shortTitle: 'Life Below Water', defaultTarget: 'Target 14.2', focus: 'Marine ecosystem conservation and blue carbon stewardship', accentHex: '#1E3A8A' },
  { number: 15, title: 'Life on Land', shortTitle: 'Life on Land', defaultTarget: 'Target 15.1', focus: 'Terrestrial biodiversity corridors and regenerative forestry', accentHex: '#166534' },
  { number: 16, title: 'Peace, Justice and Strong Institutions', shortTitle: 'Strong Institutions', defaultTarget: 'Target 16.7', focus: 'Transparent, participatory, and accountable governance', accentHex: '#1E40AF' },
  { number: 17, title: 'Partnerships for the Goals', shortTitle: 'Partnerships', defaultTarget: 'Target 17.16', focus: 'Multi-stakeholder knowledge sharing and open data', accentHex: '#172554' },
];

export function getSdgMeta(sdgNumber: number): SdgGoalMeta {
  return SDG_GOALS.find((g) => g.number === sdgNumber) ?? SDG_GOALS[12];
}
