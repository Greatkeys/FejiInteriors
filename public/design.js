export const choices = {
  sofa: {label: 'Sofa', values: ['Three-seat', 'Sectional', 'None']},
  chair: {label: 'Chair', values: ['Lounge', 'Accent pair', 'None']},
  table: {label: 'Coffee table', values: ['Walnut', 'Stone', 'None']},
  layout: {label: 'Layout', values: ['Conversation', 'Open plan']},
  wall: {label: 'Wall color', color: '#e6d8bf'},
  floor: {label: 'Floor color', color: '#a47856'},
  fabric: {label: 'Sofa fabric', color: '#66724f'},
  rug: {label: 'Rug color', color: '#d8c5a4'},
  width: {label: 'Width (m)', min: 4, max: 8, start: 5.5},
  depth: {label: 'Depth (m)', min: 4, max: 8, start: 5}
};
export const defaults = Object.fromEntries(Object.entries(choices).map(([key, option]) =>
  [key, option.values?.[0] ?? option.color ?? option.start]));
