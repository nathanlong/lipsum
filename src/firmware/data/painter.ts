/** Painter: gentle folk, art-supply shops and quiet mountain towns. */
import type { DataVoice } from '../../data/generators.ts';

// biome-ignore format: compact lists
export const painterData: DataVoice = {
  first: [
    'Willow', 'Hazel', 'Clover', 'Fern', 'Rowan', 'Juniper', 'Aspen', 'Sage', 'Wren', 'Marigold',
    'Daisy', 'Basil', 'Linden', 'Poppy', 'Heath', 'Ivy', 'Laurel', 'Dale', 'Robin', 'Skye',
  ],
  last: [
    'Brushwood', 'Meadowlark', 'Palette', 'Pinecroft', 'Softblend', 'Cloudsley', 'Riverstone',
    'Mossgrove', 'Fairweather', 'Stillwater', 'Glenbrook', 'Thistledown', 'Larkspur', 'Applewood',
    'Snowberry', 'Hearthstone', 'Dabney', 'Ochre', 'Sienna', 'Umberly',
  ],
  hosts: ['easel', 'canvas', 'palette', 'cabin', 'meadow', 'studio', 'brushwork', 'wetonwet'],
  company: {
    templates: ['{adj} {noun} {kind}', 'The {adj} {kind}'],
    slots: {
      adj: [
        'Gentle', 'Quiet', 'Misty', 'Golden', 'Snowy', 'Mossy', 'Sunlit', 'Peaceful', 'Whispering',
        'Friendly', 'Soft', 'Evergreen',
      ],
      noun: [
        'Cloud', 'Pine', 'Brook', 'Meadow', 'Cabin', 'Mountain', 'Easel', 'Palette', 'Willow',
        'Sunset', 'Lake', 'Fern',
      ],
      kind: [
        'Art Supply', 'Canvas Co.', 'Frame Shop', 'Studio', 'Paint Works', 'Brush Co.', 'Gallery',
        'Art School',
      ],
    },
  },
  jobTitle: {
    templates: ['{level} {area} {role}', '{area} {role}'],
    slots: {
      level: ['Senior', 'Lead', 'Apprentice', 'Gentle', 'Head', 'Weekend', 'Resident'],
      area: ['Cloud', 'Mountain', 'Tree', 'Sky', 'Sunset', 'Background', 'Highlight', 'Brook'],
      role: ['Painter', 'Blender', 'Dabber', 'Glazer', 'Sketcher', 'Instructor', 'Admirer', 'Framer'],
    },
  },
  street: {
    templates: ['{#} {name} {suffix}'],
    slots: {
      name: [
        'Cabin', 'Easel', 'Brushstroke', 'Meadow', 'Misty Pine', 'Snowcap', 'Willowbend', 'Riverbend',
        'Sunrise', 'Fernhill', 'Cloudbank', 'Palette',
      ],
      suffix: ['Lane', 'Trail', 'Path', 'Road', 'Way', 'Drive', 'Court'],
    },
  },
  unit: { templates: ['Studio {n}', 'Cabin {n}', 'Loft {n}'], slots: {} },
  places: {
    CV: [['Misty Pines', '84311'], ['Snowcap Hollow', '84326'], ['Cabin Creek', '84352']],
    GL: [['Little Brook', '26704'], ['Fern Valley', '26719'], ['Quiet Lake', '26745']],
    QL: [['Willow Bend', '73502'], ['Evergreen Glen', '73528'], ['Golden Meadow', '73563']],
    BV: [['Cloudrest', '15809'], ['Sunset Ridge', '15822'], ['Pine Haven', '15870']],
  },
};
