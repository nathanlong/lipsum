/**
 * Real US places as consistent {city, state, ZIP} triples: 2–5 per state,
 * every state plus DC. The ZIP is one the city really uses (usually its
 * downtown), so a generated address passes state/ZIP checks in forms. The
 * streets are invented, so a full address is unlikely to match a real one.
 */
export interface Place {
  city: string;
  state: string;
  zip: string;
}

// biome-ignore format: a compact table, one state per line
const TABLE: Record<string, [city: string, zip: string][]> = {
  AL: [['Birmingham', '35203'], ['Montgomery', '36104'], ['Huntsville', '35801'], ['Mobile', '36602']],
  AK: [['Anchorage', '99501'], ['Juneau', '99801'], ['Fairbanks', '99701']],
  AZ: [['Phoenix', '85004'], ['Tucson', '85701'], ['Flagstaff', '86001']],
  AR: [['Little Rock', '72201'], ['Fayetteville', '72701'], ['Hot Springs', '71901']],
  CA: [['Sacramento', '95814'], ['San Diego', '92101'], ['Fresno', '93721'], ['Oakland', '94612'], ['Pasadena', '91101']],
  CO: [['Denver', '80202'], ['Boulder', '80302'], ['Colorado Springs', '80903']],
  CT: [['Hartford', '06103'], ['New Haven', '06510'], ['Stamford', '06901']],
  DE: [['Wilmington', '19801'], ['Dover', '19901'], ['Newark', '19711']],
  DC: [['Washington', '20001'], ['Washington', '20003']],
  FL: [['Miami', '33130'], ['Orlando', '32801'], ['Tallahassee', '32301'], ['Tampa', '33602']],
  GA: [['Atlanta', '30303'], ['Savannah', '31401'], ['Athens', '30601']],
  HI: [['Honolulu', '96813'], ['Hilo', '96720'], ['Kailua', '96734']],
  ID: [['Boise', '83702'], ['Pocatello', '83201'], ['Idaho Falls', '83402']],
  IL: [['Springfield', '62704'], ['Chicago', '60601'], ['Peoria', '61602'], ['Naperville', '60540']],
  IN: [['Indianapolis', '46204'], ['Bloomington', '47401'], ['Fort Wayne', '46802']],
  IA: [['Des Moines', '50309'], ['Iowa City', '52240'], ['Cedar Rapids', '52401']],
  KS: [['Topeka', '66603'], ['Wichita', '67202'], ['Lawrence', '66044']],
  KY: [['Louisville', '40202'], ['Lexington', '40507'], ['Frankfort', '40601']],
  LA: [['New Orleans', '70112'], ['Baton Rouge', '70801'], ['Lafayette', '70501']],
  ME: [['Portland', '04101'], ['Augusta', '04330'], ['Bangor', '04401']],
  MD: [['Baltimore', '21202'], ['Annapolis', '21401'], ['Frederick', '21701']],
  MA: [['Boston', '02108'], ['Cambridge', '02139'], ['Worcester', '01608'], ['Springfield', '01103']],
  MI: [['Detroit', '48226'], ['Lansing', '48933'], ['Ann Arbor', '48104'], ['Grand Rapids', '49503']],
  MN: [['Minneapolis', '55401'], ['Saint Paul', '55102'], ['Duluth', '55802']],
  MS: [['Jackson', '39201'], ['Biloxi', '39530'], ['Oxford', '38655']],
  MO: [['Saint Louis', '63101'], ['Kansas City', '64106'], ['Springfield', '65806'], ['Columbia', '65201']],
  MT: [['Helena', '59601'], ['Billings', '59101'], ['Missoula', '59802'], ['Bozeman', '59715']],
  NE: [['Omaha', '68102'], ['Lincoln', '68508'], ['Kearney', '68847']],
  NV: [['Las Vegas', '89101'], ['Reno', '89501'], ['Carson City', '89701']],
  NH: [['Concord', '03301'], ['Manchester', '03101'], ['Nashua', '03060']],
  NJ: [['Newark', '07102'], ['Trenton', '08608'], ['Princeton', '08540']],
  NM: [['Santa Fe', '87501'], ['Albuquerque', '87102'], ['Las Cruces', '88001']],
  NY: [['Albany', '12207'], ['Buffalo', '14202'], ['Rochester', '14604'], ['Ithaca', '14850'], ['New York', '10001']],
  NC: [['Raleigh', '27601'], ['Charlotte', '28202'], ['Asheville', '28801'], ['Durham', '27701']],
  ND: [['Bismarck', '58501'], ['Fargo', '58102'], ['Grand Forks', '58201']],
  OH: [['Columbus', '43215'], ['Cleveland', '44114'], ['Cincinnati', '45202'], ['Dayton', '45402']],
  OK: [['Oklahoma City', '73102'], ['Tulsa', '74103'], ['Norman', '73069']],
  OR: [['Portland', '97204'], ['Salem', '97301'], ['Eugene', '97401'], ['Bend', '97701']],
  PA: [['Philadelphia', '19107'], ['Pittsburgh', '15222'], ['Harrisburg', '17101'], ['Erie', '16501']],
  RI: [['Providence', '02903'], ['Newport', '02840'], ['Warwick', '02886']],
  SC: [['Columbia', '29201'], ['Charleston', '29401'], ['Greenville', '29601']],
  SD: [['Pierre', '57501'], ['Sioux Falls', '57104'], ['Rapid City', '57701']],
  TN: [['Nashville', '37203'], ['Memphis', '38103'], ['Knoxville', '37902'], ['Chattanooga', '37402']],
  TX: [['Austin', '78701'], ['Houston', '77002'], ['Dallas', '75201'], ['San Antonio', '78205'], ['El Paso', '79901']],
  UT: [['Salt Lake City', '84101'], ['Provo', '84601'], ['Ogden', '84401']],
  VT: [['Montpelier', '05602'], ['Burlington', '05401'], ['Rutland', '05701']],
  VA: [['Richmond', '23219'], ['Norfolk', '23510'], ['Charlottesville', '22902'], ['Roanoke', '24011']],
  WA: [['Seattle', '98101'], ['Spokane', '99201'], ['Olympia', '98501'], ['Tacoma', '98402']],
  WV: [['Charleston', '25301'], ['Morgantown', '26505'], ['Huntington', '25701']],
  WI: [['Madison', '53703'], ['Milwaukee', '53202'], ['Green Bay', '54301']],
  WY: [['Cheyenne', '82001'], ['Casper', '82601'], ['Laramie', '82070']],
};

export const PLACES: readonly Place[] = Object.entries(TABLE).flatMap(([state, places]) =>
  places.map(([city, zip]) => ({ city, state, zip })),
);
