const images = {
  plumbing: {
    uri: 'https://images.unsplash.com/photo-1676210133055-eab6ef033ce3?auto=format&fit=crop&w=900&q=85',
    alt: 'Plumber repairing pipes beneath a kitchen sink',
  },
  electrical: {
    uri: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=900&q=85',
    alt: 'Electrician working on a home electrical installation',
  },
  cleaning: {
    uri: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&q=85',
    alt: 'Professional cleaner cleaning a home window',
  },
  carpentry: {
    uri: 'https://images.unsplash.com/photo-1683115099860-5379ac101bce?auto=format&fit=crop&w=900&q=85',
    alt: 'Carpenter cutting wood in a workshop',
  },
  painting: {
    uri: 'https://images.unsplash.com/photo-1562259949-e8e7689d7828?auto=format&fit=crop&w=900&q=85',
    alt: 'Painter applying fresh paint to an interior wall',
  },
  appliance: {
    uri: 'https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?auto=format&fit=crop&w=900&q=85',
    alt: 'Household washing machine in a laundry area',
  },
  ac: {
    uri: 'https://images.unsplash.com/photo-1792799881226-e841c0f9c125?auto=format&fit=crop&w=900&q=85',
    alt: 'Technician servicing an outdoor air conditioning unit',
  },
  pest: {
    uri: 'https://images.unsplash.com/photo-1552165092-3256f74ce02b?auto=format&fit=crop&w=900&q=85',
    alt: 'Close-up of a household insect related to pest control',
  },
  maintenance: {
    uri: 'https://images.unsplash.com/photo-1674649207083-281c2517ab49?auto=format&fit=crop&w=900&q=85',
    alt: 'Tradespeople working on a home renovation',
  },
};

export function getServiceVisual(name = '') {
  const value = String(name).toLowerCase();
  let visual = images.maintenance;
  if (/plumb|pipe|drain/.test(value)) visual = images.plumbing;
  else if (/electric|wiring/.test(value)) visual = images.electrical;
  else if (/clean/.test(value)) visual = images.cleaning;
  else if (/carpen|woodwork|furniture/.test(value)) visual = images.carpentry;
  else if (/paint/.test(value)) visual = images.painting;
  else if (/appliance|washer|washing|refrigerator|fridge/.test(value)) visual = images.appliance;
  else if (/\bac\b|air condition|hvac/.test(value)) visual = images.ac;
  else if (/pest|extermin|insect/.test(value)) visual = images.pest;
  else if (/mainten|handyman|home repair/.test(value)) visual = images.maintenance;
  return visual;
}

export const homeServicesHero = images.maintenance;
