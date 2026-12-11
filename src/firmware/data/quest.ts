/** Quest: wardens, guilds and holds of the mournful old realms. */
import type { DataVoice } from '../../data/generators.ts';

// biome-ignore format: compact lists
export const questData: DataVoice = {
  first: [
    'Aldmar', 'Saelith', 'Hrothen', 'Eodric', 'Corvane', 'Ilvarin', 'Garrow', 'Maelis', 'Tamsin',
    'Jodinye', 'Vey', 'Odhran', 'Caeleth', 'Wulfran', 'Quinta', 'Orka', 'Sigrid', 'Theobold',
    'Brannoc', 'Merewyn', 'Haldren', 'Ottilie',
  ],
  last: [
    'Ashwarden', 'Thornsworn', 'Greyhand', 'Lanternborn', 'Saltgrave', 'Thornbride', 'Gate-Warden',
    'Shadowsculptor', 'Skullsplitter', 'Barrowkin', 'Emberlain', 'Ravensgate', 'Duskmantle',
    'Graveborn', 'Ironvow', 'Mothwing', 'Wyrmbane', 'Bellmourne', 'Candlewick', 'Stonebrook',
  ],
  hosts: [
    'harrowmere', 'emberhold', 'hourspire', 'thornwood', 'caerodhrain', 'weepingwold', 'ashenfells',
    'drownedvale',
  ],
  company: {
    templates: ['The {order} of the {relic}', 'The {band} of {realm}', '{order} of the {adj} {relic}'],
    slots: {
      order: ['Order', 'Guild', 'Company', 'Brotherhood', 'Sisterhood', 'Circle', 'Vigil', 'House'],
      band: [
        'Wardens', 'Bell-Ringers', 'Gravekeepers', 'Lamplighters', 'Smiths', 'Pilgrims', 'Cupbearers',
        'Archivists', 'Oathkeepers', 'Sin-Eaters',
      ],
      realm: [
        'Harrowmere', 'Emberhold', 'the Pale Reach', 'the Iron Marches', 'Hourspire', 'the Thornwood',
        'Caer Odhrain', 'the Drowned Vale',
      ],
      adj: ['Unlit', 'Ashen', 'Drowned', 'Withered', 'Sunless', 'Weeping', 'Thorn-Crowned', 'Grey'],
      relic: [
        'Drowned Bell', 'Cracked Crown', 'Grave-Wax Candle', 'Silver Horn', 'Black Seal',
        'Broken Sceptre', 'Veil of Moths', 'Star-Shard', 'Ashen Hourglass', 'Thorned Circlet',
        'Lantern of Bone', 'Key to Nothing',
      ],
    },
  },
  jobTitle: {
    templates: ['{rank} {role} of the {office}', '{role} of the {office}', '{rank} {role}'],
    slots: {
      rank: ['High', 'Grand', 'Elder', 'Sworn', 'Last', 'First', 'Lesser', 'Exiled'],
      role: [
        'Steward', 'Gravewarden', 'Archivist', 'Bell-Ringer', 'Cupbearer', 'Herald', 'Oathkeeper',
        'Lamplighter', 'Sin-Eater', 'Augur', 'Witness', 'Fatesmith',
      ],
      office: [
        'Third Barrow', 'Drowned Archive', 'Lantern Road', 'Ashen Throne', 'Thorn Gate', 'Bell Tower',
        'Sunless Vault', 'Long Vigil',
      ],
    },
  },
  street: {
    templates: ['{#} {name} {suffix}'],
    slots: {
      name: [
        'Lantern', 'Gallows', 'Barrow', 'Bellfounder', 'Candlewick', 'Saltgrave', 'Thorn', 'Pilgrim',
        'Ashfall', 'Mourning', 'Wyrm', 'Crowfeather', 'Kingsrest',
      ],
      suffix: ['Road', 'Stair', 'Causeway', 'Way', 'Gate', 'Path', 'Lane', 'Row'],
    },
  },
  unit: { templates: ['Tower {n}', 'Crypt {n}', 'Barrow {n}', 'Cell {n}', 'Vault {n}'], slots: {} },
  places: {
    AF: [['Harrowmere', '71304'], ['Emberhold', '71322'], ['Cinderbrook', '71359']],
    IM: [['Caer Odhrain', '28411'], ['Hourspire', '28436'], ['Gallowsford', '28470']],
    DV: [['Duskwater', '36602'], ['Weepingwold', '36618'], ['Saltmere', '36645']],
    TW: [['Briarholt', '51907'], ['Thornwick', '51923'], ['Mossgrave', '51961']],
    SB: [['Gravenhold', '60215'], ['Lowbarrow', '60238'], ['Candlemere', '60276']],
  },
};
