/** Hacker: handles-as-names, shady tech outfits and a neon grid of cities. */
import type { DataVoice } from '../../data/generators.ts';

// biome-ignore format: compact lists
export const hackerData: DataVoice = {
  first: [
    'Vex', 'Nova', 'Jett', 'Kai', 'Zara', 'Rook', 'Pixel', 'Echo', 'Hex', 'Lux', 'Juno', 'Sable',
    'Kade', 'Nyx', 'Tess', 'Dash', 'Rune', 'Mallory', 'Ziggy', 'Blaze',
  ],
  last: [
    'Kernel', 'Vector', 'Static', 'Cache', 'Proxy', 'Override', 'Chrome', 'Voltage', 'Glitch',
    'Patch', 'Strobe', 'Bitwright', 'Nullman', 'Stack', 'Fiber', 'Daemon', 'Lockwood', 'Overclock',
    'Sudo', 'Bytesize',
  ],
  hosts: ['mainframe', 'grid', 'backdoor', 'sysop', 'rootshell', 'zeroday', 'bbs', 'wetware'],
  company: {
    templates: ['{adj} {noun} {kind}', '{noun}{tail} {kind}'],
    slots: {
      adj: [
        'Neon', 'Chrome', 'Black', 'Quantum', 'Phantom', 'Binary', 'Cobalt', 'Static', 'Midnight',
        'Hyper', 'Vapor', 'Zero',
      ],
      noun: [
        'Kernel', 'Circuit', 'Vector', 'Signal', 'Pulse', 'Grid', 'Cipher', 'Daemon', 'Socket',
        'Lattice', 'Proxy', 'Packet',
      ],
      tail: ['Tek', 'Soft', 'Net', 'Corp', 'Logic', 'Sys'],
      kind: ['Systems', 'Dynamics', 'Cybernetics', 'Data', 'Networks', 'Labs', 'Industries'],
    },
  },
  jobTitle: {
    templates: ['{level} {area} {role}', '{area} {role}'],
    slots: {
      level: ['Senior', 'Lead', 'Rogue', 'Principal', 'Chief', 'Night-Shift', 'Freelance'],
      area: ['Firewall', 'Mainframe', 'Packet', 'Kernel', 'Encryption', 'Backdoor', 'Uplink', 'Exploit'],
      role: ['Whisperer', 'Wrangler', 'Infiltrator', 'Architect', 'Operator', 'Engineer', 'Jockey', 'Breaker'],
    },
  },
  street: {
    templates: ['{num} {name} {suffix}', '{#} {name} {suffix}'],
    slots: {
      num: ['404', '1337', '8080', '127', '443', '22', '1024', '65535', '4096', '256', '0', '3000'],
      name: [
        'Mainframe', 'Neon', 'Packet', 'Firewall', 'Uplink', 'Kernel', 'Circuit', 'Gigabit', 'Silicon',
        'Daemon', 'Proxy', 'Overclock',
      ],
      suffix: ['Avenue', 'Lane', 'Boulevard', 'Alley', 'Loop', 'Way', 'Row'],
    },
  },
  unit: { templates: ['Server Room {n}', 'Rack {n}', 'Sublevel {n}', 'Node {n}'], slots: {} },
  places: {
    NX: [['Port Static', '90410'], ['Neon Harbor', '90433'], ['Chrome Bay', '90467']],
    DX: [['Gigaburg', '13308'], ['Lagport', '13329'], ['Pingston', '13371']],
    ZX: [['Bitwater', '47202'], ['Cache Falls', '47215'], ['Root City', '47250']],
    QT: [['Packet Springs', '82106'], ['Overclock', '82134'], ['Datahaven', '82188']],
  },
};
