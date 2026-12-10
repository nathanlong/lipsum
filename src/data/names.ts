/**
 * Given names (common in US Social Security baby-name data across decades and
 * communities) and surnames (common in US Census surname data). Both sources
 * are public domain. A few keep their accents; emails strip them.
 */
// biome-ignore format: a compact word list
export const FIRST_NAMES = [
  'Aaliyah', 'Aaron', 'Abigail', 'Adrian', 'Aisha', 'Alejandro', 'Alex', 'Alexis', 'Alice', 'Alicia',
  'Amara', 'Amir', 'Ana', 'Andre', 'Andrea', 'Andrew', 'Angela', 'Anthony', 'Ari', 'Arjun',
  'Ashley', 'Austin', 'Ava', 'Avery', 'Beatriz', 'Benjamin', 'Bianca', 'Brandon', 'Brian', 'Brianna',
  'Caleb', 'Camila', 'Carlos', 'Carmen', 'Carter', 'Cassandra', 'Charles', 'Chloé', 'Chris', 'Claire',
  'Cristina', 'Daniel', 'Danielle', 'Darius', 'David', 'Deja', 'Derek', 'Destiny', 'Devon', 'Diana',
  'Diego', 'Dominic', 'Dylan', 'Elena', 'Elijah', 'Elise', 'Emily', 'Emma', 'Eric', 'Esther',
  'Ethan', 'Evelyn', 'Fatima', 'Felix', 'Fernando', 'Fiona', 'Gabriel', 'Gabriela', 'Grace', 'Hannah',
  'Hassan', 'Hector', 'Henry', 'Hiro', 'Imani', 'Isaac', 'Isabel', 'Isaiah', 'Ivan', 'Jada',
  'Jamal', 'James', 'Jasmine', 'Javier', 'Jayden', 'Jenna', 'Jennifer', 'Jessica', 'Jin', 'Joanna',
  'Jordan', 'José', 'Joseph', 'Joshua', 'Julia', 'Julian', 'Justin', 'Kai', 'Kamala', 'Karen',
  'Karina', 'Keisha', 'Kenji', 'Kevin', 'Keyla', 'Kiara', 'Laila', 'Lauren', 'Layla', 'Leah',
  'Leo', 'Liam', 'Lily', 'Linda', 'Logan', 'Lucas', 'Lucía', 'Luis', 'Luna', 'Madison',
  'Malik', 'Marcus', 'Maria', 'Mariana', 'Mark', 'Marisol', 'Mateo', 'Maya', 'Megan', 'Mei',
  'Melissa', 'Mia', 'Michael', 'Michelle', 'Miguel', 'Mila', 'Mohammed', 'Monica', 'Nadia', 'Naomi',
  'Natalie', 'Nathan', 'Nia', 'Nicholas', 'Nicole', 'Noah', 'Nora', 'Olivia', 'Omar', 'Oscar',
  'Owen', 'Pablo', 'Patricia', 'Paul', 'Pedro', 'Priya', 'Rachel', 'Rafael', 'Rahul', 'Raymond',
  'Rebecca', 'Renée', 'Ricardo', 'Riley', 'Rosa', 'Ryan', 'Samantha', 'Samuel', 'Sara', 'Sean',
  'Sebastian', 'Simone', 'Sofia', 'Stephanie', 'Steven', 'Sun', 'Tamika', 'Tanya', 'Taylor', 'Terrence',
  'Thomas', 'Tiana', 'Timothy', 'Tomás', 'Trevor', 'Tyler', 'Valeria', 'Vanessa', 'Victor', 'Victoria',
  'Vikram', 'Wei', 'William', 'Xavier', 'Yasmin', 'Yusuf', 'Zachary', 'Zainab', 'Zoë', 'Zuri',
] as const;

// biome-ignore format: a compact word list
export const LAST_NAMES = [
  'Abbott', 'Acosta', 'Adams', 'Aguilar', 'Ahmed', 'Alexander', 'Ali', 'Allen', 'Alvarez', 'Anderson',
  'Bailey', 'Baker', 'Banks', 'Barnes', 'Bell', 'Bennett', 'Brooks', 'Brown', 'Bryant', 'Butler',
  'Campbell', 'Carter', 'Castillo', 'Castro', 'Chan', 'Chavez', 'Chen', 'Choi', 'Clark', 'Coleman',
  'Collins', 'Cook', 'Cooper', 'Cruz', 'Daniels', 'Davis', 'Delgado', 'Diaz', 'Dixon', 'Duong',
  'Edwards', 'Ellis', 'Evans', 'Fernandez', 'Fischer', 'Fisher', 'Flores', 'Ford', 'Foster', 'Garcia',
  'Gibson', 'Gomez', 'Gonzalez', 'Gordon', 'Graham', 'Gray', 'Green', 'Griffin', 'Gupta', 'Gutierrez',
  'Hall', 'Hamilton', 'Harris', 'Hayes', 'Henderson', 'Hernandez', 'Herrera', 'Hill', 'Hoang', 'Holmes',
  'Howard', 'Huang', 'Hughes', 'Hunt', 'Ibrahim', 'Jackson', 'James', 'Jenkins', 'Jimenez', 'Johnson',
  'Jones', 'Jordan', 'Kang', 'Kaur', 'Kelly', 'Khan', 'Kim', 'King', 'Kowalski', 'Kumar',
  'Lam', 'Lee', 'Lewis', 'Li', 'Liu', 'Long', 'Lopez', 'Martin', 'Martinez', 'Mendoza',
  'Meyer', 'Miller', 'Mitchell', 'Moore', 'Morales', 'Moreno', 'Morgan', 'Morris', 'Murphy', 'Murray',
  'Myers', 'Nakamura', 'Nelson', 'Nguyen', 'Nowak', "O'Brien", 'Okafor', 'Okoro', 'Olson', 'Ortiz',
  'Owens', 'Park', 'Parker', 'Patel', 'Perez', 'Perry', 'Peterson', 'Pham', 'Phillips', 'Powell',
  'Price', 'Quinn', 'Ramirez', 'Ramos', 'Reed', 'Reyes', 'Reynolds', 'Rivera', 'Roberts', 'Robinson',
  'Rodriguez', 'Rogers', 'Romero', 'Ross', 'Ruiz', 'Russell', 'Sanchez', 'Sanders', 'Santos', 'Schmidt',
  'Scott', 'Shah', 'Shapiro', 'Silva', 'Simmons', 'Singh', 'Smith', 'Soto', 'Stewart', 'Sullivan',
  'Takahashi', 'Tanaka', 'Taylor', 'Thomas', 'Thompson', 'Torres', 'Tran', 'Turner', 'Vargas', 'Vasquez',
  'Vega', 'Wagner', 'Walker', 'Wallace', 'Wang', 'Ward', 'Washington', 'Watson', 'Weber', 'West',
  'White', 'Williams', 'Wilson', 'Wong', 'Wood', 'Wright', 'Wu', 'Yamamoto', 'Yang', 'Young',
  'Yusuf', 'Zhang', 'Zhao', 'Zimmerman', 'Dubois', 'Becker', 'Rossi', 'Novak', 'Mensah', 'Adeyemi',
] as const;
