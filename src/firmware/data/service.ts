/** Service: the repair depot's staff, suppliers and industrial parks. */
import type { DataVoice } from '../../data/generators.ts';

// biome-ignore format: compact lists
export const serviceData: DataVoice = {
  first: [
    'Gus', 'Marge', 'Dot', 'Hank', 'Vern', 'Lorna', 'Merv', 'Bev', 'Stan', 'Doris', 'Wendell',
    'Opal', 'Rudy', 'Irma', 'Clyde', 'Faye', 'Otis', 'Gail', 'Lyle', 'Norma', 'Earl', 'Rita',
  ],
  last: [
    'Ratchett', 'Gaskell', 'Bolton', 'Rivetti', 'Coyle', 'Spindler', 'Ohmsted', 'Sprockett',
    'Hexley', 'Shimwell', 'Tappett', 'Brazier', 'Wirth', 'Kettering', 'Lugg', 'Plumb', 'Stroud',
    'Torkelson', 'Fusco', 'Gauger',
  ],
  hosts: ['depot', 'bench', 'repairs', 'parts', 'fieldservice', 'warranty', 'calibration', 'dispatch'],
  company: {
    templates: ['{adj} {part} {kind} {suffix}', '{adj} {kind} & {kind}', '{part} & {part} {suffix}'],
    slots: {
      adj: [
        'Precision', 'Tri-County', 'Reliable', 'Certified', 'Midstate', 'Standard', 'Consolidated',
        'Twin City', 'Lakeside', 'Hometown', 'Northside', 'Bench-Tested',
      ],
      part: [
        'Fastener', 'Relay', 'Gasket', 'Spindle', 'Bearing', 'Circuit', 'Valve', 'Coil', 'Hinge',
        'Capacitor', 'Switch', 'Sprocket',
      ],
      kind: ['Repair', 'Service', 'Parts', 'Supply', 'Calibration', 'Salvage', 'Refurbishing'],
      suffix: ['Co.', 'Inc.', '& Sons', 'Depot', 'Works'],
    },
  },
  jobTitle: {
    templates: ['{level} {area} {role}', '{area} {role}'],
    slots: {
      level: ['Senior', 'Lead', 'Junior', 'Chief', 'Night-Shift', 'Apprentice', 'Certified'],
      area: ['Bench', 'Field', 'Warranty', 'Parts', 'Calibration', 'Depot', 'Diagnostics', 'Returns'],
      role: ['Technician', 'Inspector', 'Repairer', 'Coordinator', 'Clerk', 'Specialist', 'Mechanic'],
    },
  },
  street: {
    templates: ['{#} {name} {suffix}'],
    slots: {
      name: [
        'Industrial', 'Depot', 'Foundry', 'Warehouse', 'Freight', 'Rail Spur', 'Commerce', 'Factory',
        'Kiln', 'Mill Race', 'Turbine', 'Assembly',
      ],
      suffix: ['Road', 'Boulevard', 'Parkway', 'Drive', 'Court', 'Way'],
    },
  },
  unit: {
    templates: ['Bay {n}', 'Dock {n}', 'Bench {n}', 'Loading Door {n}', 'Unit {n}'],
    slots: {},
  },
  places: {
    RV: [['Port Rivet', '58204'], ['Spindle Falls', '58219'], ['Gasket City', '58231']],
    GX: [['New Torque', '63107'], ['Ferrite', '63142'], ['Coil Springs', '63158']],
    BZ: [['Millbrook Junction', '41720'], ['Anvil', '41736'], ['Ballast Bay', '41751']],
    XF: [['Flux Harbor', '29903'], ['Socket Hollow', '29917'], ['East Ohmsted', '29948']],
  },
};
