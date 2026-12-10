/** Word lists for phone numbers, streets, companies and job titles (spec/data.md). */

/** Real, in-service area codes from across the country. */
// biome-ignore format: a compact list
export const AREA_CODES = [
  '202', '206', '207', '210', '212', '213', '214', '215', '303', '305', '312', '313', '314', '317',
  '323', '401', '404', '406', '412', '414', '415', '503', '504', '505', '512', '602', '612', '615',
  '617', '702', '704', '713', '801', '802', '808', '816', '860', '907', '919', '971',
] as const;

// biome-ignore format: a compact list
export const STREET_NAMES = [
  // trees
  'Maple', 'Oak', 'Pine', 'Cedar', 'Elm', 'Birch', 'Willow', 'Walnut', 'Chestnut', 'Aspen', 'Spruce',
  'Magnolia', 'Juniper', 'Hickory', 'Sycamore', 'Dogwood', 'Linden',
  // numbers
  '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '12th', '14th', '21st', '33rd',
  // common names
  'Park', 'Lake', 'Hill', 'Main', 'Church', 'Center', 'Highland', 'Sunset', 'River', 'Meadow',
  'Ridge', 'Spring', 'Mill', 'Forest', 'Prospect', 'Franklin', 'Madison', 'Lincoln', 'Jefferson',
  'Washington', 'Hillcrest', 'Lakeview', 'Orchard', 'Harbor', 'Valley', 'College',
] as const;

export const STREET_SUFFIXES = [
  'Street',
  'Avenue',
  'Road',
  'Lane',
  'Drive',
  'Court',
  'Way',
] as const;

// biome-ignore format: a compact list
export const COMPANY_ADJECTIVES = [
  'Bright', 'Quiet', 'Copper', 'Northwind', 'Tall', 'Clear', 'Open', 'Little', 'Steady', 'Brave',
  'Kindred', 'Bold', 'Upward', 'Even', 'Simple', 'Honest', 'Hidden', 'Rolling', 'Sunny', 'Lucky',
  'Swift', 'Gentle', 'Prairie', 'Coastal', 'Highland', 'Woven', 'Paper', 'Cobalt', 'Amber', 'Slate',
] as const;

// biome-ignore format: a compact list
export const COMPANY_NOUNS = [
  'Harbor', 'Pine', 'Lantern', 'Meadow', 'Anchor', 'Bridge', 'Compass', 'Field', 'Grove', 'Kettle',
  'Ladder', 'Orchard', 'Pebble', 'River', 'Signal', 'Sparrow', 'Thimble', 'Willow', 'Beacon', 'Canyon',
  'Fern', 'Hollow', 'Juniper', 'Marble', 'Otter', 'Quarry', 'Ridge', 'Spruce', 'Tide', 'Wren',
] as const;

// biome-ignore format: a compact list
export const COMPANY_INDUSTRIES = [
  'Supply', 'Labs', 'Studio', 'Works', 'Design', 'Analytics', 'Logistics', 'Foods', 'Health',
  'Software', 'Media', 'Outfitters', 'Builders', 'Ventures', 'Systems', 'Goods',
] as const;

export const COMPANY_SUFFIXES = ['Inc.', 'LLC', 'Co.', 'Group', 'Partners'] as const;

/**
 * Well-known brands the word lists could otherwise spell. A generated company
 * never matches one (compared without its suffix, case-insensitive).
 */
// biome-ignore format: a compact list
export const BRAND_DENY_LIST = [
  'Bright Horizons', 'Copper Mountain', 'Clear Channel', 'Open Road', 'Little Caesars', 'Bold Rock',
  'Even Hotels', 'Honest Company', 'Hidden Valley', 'Rolling Stone', 'Sunny Delight', 'Lucky Brand',
  'Swift Transportation', 'Coastal Carolina', 'Amber Road', 'Slate', 'Harbor Freight', 'Pine Sol',
  'Anchor Brewing', 'Compass Group', 'Beacon Health', 'Canyon Ranch', 'Marble Slab', 'Otter Box',
  'Ridge Wallet', 'Tide', 'Kettle Brand', 'Brave Software', 'Simple Mills', 'Cobalt Robotics',
  'Signal', 'Highland Park', 'Steady State', 'Upward Sports', 'Quiet Logistics', 'Paper Source',
  'Clear Labs', 'Open Systems', 'Swift Media', 'Bright Health', 'Little Labs', 'Tall Tree Health',
] as const;

export const JOB_LEVELS = ['Junior', 'Senior', 'Lead', 'Principal', 'Staff', 'Associate'] as const;

// biome-ignore format: a compact list
export const JOB_AREAS = [
  'Product', 'Data', 'Marketing', 'Sales', 'Operations', 'Customer Success', 'Finance', 'Content',
  'Brand', 'Research', 'Platform', 'Security', 'People', 'Partnerships',
] as const;

// biome-ignore format: a compact list
export const JOB_ROLES = [
  'Designer', 'Engineer', 'Manager', 'Analyst', 'Specialist', 'Coordinator', 'Strategist',
  'Director', 'Consultant', 'Writer', 'Architect',
] as const;
