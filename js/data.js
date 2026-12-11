// ===== GAME DATA: menus, courses, quizzes, NPC lines, characters =====
const MAJORS = [
  { id: 'cs', name: 'Computer Science', track: 'prog' },
  { id: 'mis', name: 'Management Information Systems', track: 'prog' },
  { id: 'ba', name: 'Business Administration', track: 'biz' },
  { id: 'econ', name: 'Economics', track: 'biz' },
  { id: 'law', name: 'Law with Public Policy', track: 'biz' },
  { id: 'ce', name: 'Computer Engineering', track: 'eng' },
  { id: 'ee', name: 'Electrical & Electronic Engineering', track: 'eng' },
  { id: 'me', name: 'Mechanical Engineering', track: 'eng' },
];

const COURSES = {
  lead: { name: 'Leadership Seminar I', short: 'Leadership', place: 'A11', room: 'STEM Building 204', lecturer: 'drOwusu' },
  comm: { name: 'Written & Oral Communication', short: 'Communication', place: 'A3', room: 'Apt Hall 104', lecturer: 'msQuaye' },
  calc: { name: 'Pre-Calculus & Calculus', short: 'Calculus', place: 'A4', room: 'Jackson Hall 115', lecturer: 'mrTetteh' },
  fde: { name: 'Foundations of Design & Entrepreneurship', short: 'FDE', place: 'A8', room: 'Nutor Hall 100', lecturer: 'mrAsare' },
  prog: { name: 'Programming I (Python)', short: 'Programming', place: 'A5', room: 'Databank Foundation Hall 218', lecturer: 'drOfori' },
  eng: { name: 'Introduction to Engineering', short: 'Intro to Engineering', place: 'A7', room: 'King Engineering 101', lecturer: 'drOfori' },
  biz: { name: 'Principles of Economics & Business', short: 'Economics & Business', place: 'A8', room: 'Nutor Hall 216', lecturer: 'drBoateng' },
};
// weekday (1=Mon..5=Fri) -> list of [hour, courseKey or 'track']
// Ashesi-style day: classes run between 08:00 and 16:30, 75 minutes each, at most 3 a day.
// Slots: 08:00, 09:30, 11:00, (lunch), 13:30, 15:15 (ends 16:30).
const SCHEDULE = {
  1: [[8, 'lead'], [11, 'calc'], [13.5, 'track']],
  2: [[8, 'comm'], [11, 'fde'], [15.25, 'calc']],
  3: [[9.5, 'lead'], [11, 'calc'], [15.25, 'track']],
  4: [[8, 'comm'], [11, 'fde'], [13.5, 'track']],
  5: [[9.5, 'lead'], [13.5, 'fde']],
};
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// food: [name, price, hunger, energy, stress]
const MENUS = {
  akorno: { title: 'Akorno: local dishes', items: [['Jollof rice & chicken', 40, 55, 5, -3], ['Waakye with egg & spaghetti', 35, 55, 5, -2], ['Banku & okro stew with fish', 40, 60, 4, -3], ['Red-red (beans & fried plantain)', 30, 45, 5, -2], ['Fried rice & grilled fish', 45, 55, 5, -3], ['Sobolo (hibiscus drink)', 10, 5, 4, -2]] },
  hallmark: { title: 'Hallmark Café: continental & grill', items: [['Grilled chicken & chips', 55, 55, 4, -4], ['Spaghetti bolognese', 45, 50, 4, -3], ['Crepes', 10, 18, 4, -3], ['Garden salad', 30, 22, 4, -3], ['Baked beans', 5, 12, 2, 0], ['Fruit smoothie', 20, 10, 6, -3]] },
  grill: { title: 'The Grill', items: [['Grilled chicken & chips', 55, 55, 4, -5], ['Chicken shawarma', 50, 45, 3, -5], ['Beef burger', 50, 45, 3, -4], ['Ice cream cup', 20, 8, 3, -8]] },
  bliss: { title: 'Bliss Lounge', items: [['Coffee (big cup)', 20, 3, 25, 2], ['Meat pie', 15, 18, 3, -2], ['Pizza slice', 30, 28, 3, -4], ['Hot chocolate & bofrot', 18, 15, 8, -5]] },
  chopbar: { title: "Psalm 23 Chop Bar: Auntie Akos", items: [['Banku & grilled tilapia with pepper', 60, 70, 5, -6], ['Fufu & light soup with goat meat', 55, 70, 3, -6], ['Kenkey & fried fish with pepper', 30, 55, 4, -3], ['Waakye (local style)', 25, 50, 4, -3], ['Palm wine (calabash)', 15, 5, -5, -10]] },
  store: { title: "God's Time Provision Store", items: [['Sachet "pure water" (x3)', 3, 2, 3, 0], ['Malt drink', 12, 8, 6, -2], ['Digestive biscuits', 10, 15, 2, 0], ['Data bundle (2GB)', 20, 0, 0, -6], ['Instant noodles (cook in hall)', 12, 30, 0, 0], ['Pringles (small can)', 18, 14, 2, -3], ['Chocolate bar', 12, 8, 5, -4], ['Cereal & milk (box)', 35, 25, 4, -1], ['Microwave popcorn', 10, 10, 1, -3]] },
  bmarket: { title: 'Berekuso Market', items: [['Ripe mangoes', 10, 15, 4, -2], ['Fresh pineapple', 15, 18, 4, -2], ['Roasted plantain & groundnuts', 12, 28, 3, -2], ['Coconut', 8, 10, 6, -2]] },
  madina: { title: 'Madina Market', items: [['Kelewele & groundnuts', 20, 25, 3, -4], ['Fan Ice / FanYogo', 7, 5, 4, -4], ['Phone charger', 60, 0, 0, -3, 'charger'], ['Bag of rice (for the hall)', 80, 0, 0, 0, 'rice'], ['Sugar cane', 5, 8, 6, -2]] },
  makola: { title: 'Makola Market', items: [['Ankara fabric (6 yards)', 150, 0, 0, -2, 'fabric'], ['Grilled corn', 8, 15, 3, -2], ['Tom brown & koko', 12, 25, 6, -2], ['Shea butter', 25, 0, 0, -3, 'shea']] },
};

const CLUBS = [
  ['Ashesi Debate Society', 'Tonight\'s motion: "This house believes Africa\'s future is in its cities." The arguments get heated!'],
  ['Ashesi Robotics Club', 'You help wire a line-following robot for the next competition.'],
  ['Women in STEM', 'A panel of alumnae talks about building tech careers across Africa.'],
  ['Ashesi Model United Nations', 'You represent Ghana in a mock Security Council debate on climate migration.'],
  ['Christian Fellowship', 'Worship songs and a short reflection on purpose and service.'],
  ['Muslim Students Association', 'A welcoming discussion on faith, community and campus life.'],
  ['Ashesi Entrepreneurship Club', 'Founders from Accra share how they raised their first cedis.'],
  ['Drama & Spoken Word Society', 'An open-mic night: poetry in English, Twi and Pidgin.'],
];
const PLACE_INFO = {
  U1: 'Ashesi harvests rainwater from every roof on campus. It is treated here and becomes drinkable water.',
  U2: "The biodigester turns campus sewage into biogas, which is used for cooking in the kitchen. The treated water irrigates the gardens.",
  S4: 'Isolation wards, managed by Natembea Health Centre, for students with infectious illness.',
  F1: 'Leonard House: faculty & staff housing on the west side of campus. Kids playing outside, a lecturer watering plants.',
  durbar: 'The Durbar Grounds. Every year Berekuso celebrates the Ohum festival here, usually around February, marking the new harvest with drumming, dancing and the chiefs in full regalia.',
  hhostel: "A private student hostel in Berekuso. Some upperclassmen live off-campus here and walk up the hill every morning.",
  gate: 'The Main University Checkpoint. Security checks every car and visitor coming up the hill.',
};

// ---- quiz banks: [question, [options], correctIndex]
const QUIZ = {
  lead: [
    ["Ashesi's Honor Code lets students write exams without invigilators. What is the core idea behind it?", ['Trust and personal integrity', 'Saving money on staff', 'Exams are easier that way', 'Lecturers are too busy'], 0],
    ["Ashesi's mission is to educate a new generation of ______ leaders in Africa.", ['wealthy, famous', 'ethical, entrepreneurial', 'political, powerful', 'technical, quiet'], 1],
    ['A leader finds a mistake that unfairly benefits their own team. The most ethical response is to…', ['Keep quiet, it helps us', 'Disclose it and correct it', 'Blame another team', 'Wait to see if anyone notices'], 1],
    ["'Servant leadership' means…", ['The leader serves food at events', "Putting the growth and needs of others first", 'Following orders without question', 'Leading only small groups'], 1],
    ['In a group project, one member is not contributing. The best first step is to…', ['Report them immediately', 'Do their work yourself', 'Talk privately to understand and agree on tasks', 'Remove their name'], 2],
    ["The 'tragedy of the commons' describes…", ['A sad play at the theatre', 'Shared resources being overused by self-interested individuals', 'Unemployment in cities', 'Too many public holidays'], 1],
    ['Which is an example of moral courage?', ['Speaking up against cheating even when it is unpopular', 'Winning a football match', 'Getting the highest grade', 'Being the loudest in class'], 0],
    ["The Ubuntu philosophy is often summarised as…", ['"Every man for himself"', '"I am because we are"', '"Time is money"', '"Knowledge is power"'], 1],
  ],
  comm: [
    ['A good thesis statement should be…', ['A question', 'A clear, arguable claim', 'A list of facts', 'A famous quote'], 1],
    ['Which of these is a primary source?', ['A Wikipedia article', 'A textbook summary', 'An interview transcript you conducted', 'A movie review'], 2],
    ['An APA in-text citation includes…', ["The author's last name and year", 'Only the title', 'The page count', 'The publisher city'], 0],
    ['Which counts as plagiarism?', ['Quoting with citation', 'Paraphrasing without citing the source', 'Using your own data', 'Citing a lecture'], 1],
    ["Choose the correct word: '____ going to Accra on Saturday.'", ['Their', 'There', "They're", 'Thier'], 2],
    ["'Ethos' in persuasion appeals to the speaker's…", ['Emotions', 'Logic', 'Credibility', 'Speed'], 2],
    ['The purpose of a topic sentence is to…', ['End the essay', 'Introduce the main idea of a paragraph', 'List references', 'Thank the reader'], 1],
    ['The best way to open a persuasive speech is with…', ['An apology for being nervous', 'A compelling hook relevant to the audience', 'Your full CV', 'Reading the slides'], 1],
  ],
  calc: [
    ['d/dx (x²) = ?', ['x', '2x', 'x²', '2'], 1],
    ['d/dx (3x³) = ?', ['9x²', '3x²', 'x³', '6x'], 0],
    ['∫ 2x dx = ?', ['2', 'x² + C', '2x² + C', 'x + C'], 1],
    ['lim (x→0) sin(x)/x = ?', ['0', '∞', '1', 'undefined'], 2],
    ['What is the slope of y = 4x − 7?', ['−7', '4', '7', '−4'], 1],
    ['If f(x) = x² + 1, then f(3) = ?', ['7', '9', '10', '6'], 2],
    ['d/dx (eˣ) = ?', ['x·eˣ⁻¹', 'eˣ', 'ln x', '1'], 1],
    ['The derivative of the constant 5 is…', ['5', '1', '0', 'x'], 2],
  ],
  fde: [
    ['The first stage of design thinking is…', ['Prototype', 'Test', 'Empathize', 'Sell'], 2],
    ['MVP stands for…', ['Most Valuable Player', 'Minimum Viable Product', 'Maximum Value Price', 'Main Venture Plan'], 1],
    ['The best way to validate a business idea is to…', ['Ask your mum', 'Talk to real potential customers', 'Build everything first', 'Copy a big company'], 1],
    ['A prototype is…', ['The final product', 'An early, testable version of an idea', 'A patent', 'A marketing poster'], 1],
    ["A 'value proposition' explains…", ['Why customers should choose your product', 'How much tax to pay', 'Who your investors are', 'The company logo'], 0],
    ['Revenue minus costs equals…', ['Sales', 'Profit', 'Capital', 'Assets'], 1],
    ["To 'iterate' means to…", ['Give up', 'Improve repeatedly based on feedback', 'Raise prices', 'Hire more people'], 1],
    ["A 'customer segment' is…", ['A specific group of people you serve', 'A part of the shop', 'A discount', 'A type of invoice'], 0],
  ],
  prog: [
    ['What does print(2 + 3 * 4) output in Python?', ['20', '14', '24', '9'], 1],
    ['len("Ashesi") returns…', ['5', '6', '7', 'Error'], 1],
    ['[1, 2, 3] in Python is a…', ['tuple', 'dict', 'list', 'string'], 2],
    ['for i in range(3): print(i) prints…', ['1 2 3', '0 1 2', '0 1 2 3', '3'], 1],
    ['"Ashesi"[0] gives…', ['"A"', '"s"', '"i"', 'Error'], 0],
    ['What is 10 // 3 in Python?', ['3.33', '3', '4', '1'], 1],
    ['Which keyword defines a function?', ['func', 'function', 'def', 'lambda only'], 2],
    ['A loop that never stops is called…', ['A for-loop', 'An infinite loop', 'A recursion', 'A bug report'], 1],
  ],
  eng: [
    ["Ohm's law states…", ['V = IR', 'P = mv', 'F = ma²', 'E = IR²'], 0],
    ['The SI unit of force is the…', ['Joule', 'Watt', 'Newton', 'Pascal'], 2],
    ['Two 2Ω resistors in series give…', ['1Ω', '2Ω', '4Ω', '0.5Ω'], 2],
    ['Acceleration due to gravity on Earth is about…', ['1 m/s²', '9.8 m/s²', '98 m/s²', '0.98 m/s²'], 1],
    ['A free-body diagram shows…', ['Forces acting on an object', 'A circuit layout', 'Stock prices', 'Building plans'], 0],
    ['The SI unit of power is the…', ['Volt', 'Watt', 'Ampere', 'Ohm'], 1],
    ['Which is a renewable energy source?', ['Coal', 'Diesel', 'Solar', 'Natural gas'], 2],
    ['Two 4Ω resistors in parallel give…', ['8Ω', '4Ω', '2Ω', '1Ω'], 2],
  ],
  biz: [
    ['The law of demand: when price rises, quantity demanded…', ['Rises', 'Falls', 'Stays the same', 'Doubles'], 1],
    ['GDP measures…', ['Government debt', 'The total value of final goods & services produced', 'Population growth', 'Exports only'], 1],
    ['Opportunity cost is…', ['The price on the tag', 'The value of the next best alternative given up', 'A tax', 'Free money'], 1],
    ['Inflation is…', ['A general rise in the price level', 'A fall in prices', 'More jobs', 'A strong currency'], 0],
    ["Ghana's currency is the…", ['Naira', 'Shilling', 'Cedi', 'Rand'], 2],
    ['Which is a fixed cost for a shop?', ['Monthly rent', 'Raw materials', 'Packaging per item', 'Sales commission'], 0],
    ['A typical supply curve slopes…', ['Downward', 'Upward', 'Flat', 'In a circle'], 1],
    ['The break-even point is where…', ['Revenue = total cost', 'Profit is highest', 'Prices are lowest', 'Sales stop'], 0],
  ],
  kids: [
    ['A pupil asks: "What is 7 × 8?"', ['54', '56', '64', '48'], 1],
    ['"What is the capital of Ghana?"', ['Kumasi', 'Tamale', 'Accra', 'Cape Coast'], 2],
    ['"What is ½ + ¼?"', ['¾', '⅔', '2/6', '1'], 0],
    ['"Who was Ghana\'s first president?"', ['J.J. Rawlings', 'Kwame Nkrumah', 'John Kufuor', 'Yaa Asantewaa'], 1],
  ],
};

// ---- characters (fictional people)
const CAST = {
  officer: { name: 'Officer Mensah', role: 'Campus Security', look: { skin: '#5a3a24', hair: 'cap', hairColor: '#1d2b44', top: '#1d2b44', bottom: '#1d2b44', bottomType: 'pants' } },
  porter: { name: 'Uncle Kwesi', role: 'Head Porter', look: { skin: '#4a2f1d', hair: 'bald', hairColor: '#222', top: '#6b4f2a', bottom: '#2b2b2b', bottomType: 'pants' } },
  drOwusu: { name: 'Dr. Abena Owusu', role: 'Leadership Faculty', look: { skin: '#6b4429', hair: 'bun', hairColor: '#111', top: '#7a1f2b', bottom: '#d9a441', bottomType: 'dress', female: true } },
  msQuaye: { name: 'Ms. Esi Quaye', role: 'Communication Lecturer', look: { skin: '#7a5034', hair: 'braids', hairColor: '#1a1a1a', top: '#2e6b8a', bottom: '#222', bottomType: 'skirt', female: true } },
  mrTetteh: { name: 'Mr. Daniel Tetteh', role: 'Mathematics Lecturer', look: { skin: '#3f2817', hair: 'short', hairColor: '#111', top: '#f0f0f0', bottom: '#333', bottomType: 'pants', tie: '#7a1f2b' } },
  drOfori: { name: 'Dr. Nana Ofori', role: 'Computer Science & Engineering', look: { skin: '#5a3a24', hair: 'short', hairColor: '#555', top: '#3b5b7a', bottom: '#2b2b2b', bottomType: 'pants', glasses: true } },
  drBoateng: { name: 'Dr. Akua Boateng', role: 'Economics Lecturer', look: { skin: '#6b4429', hair: 'puff', hairColor: '#111', top: '#c0392b', bottom: '#222', bottomType: 'skirt', female: true, glasses: true } },
  mrAsare: { name: 'Mr. Kojo Asare', role: 'EISC Coordinator & FDE Lecturer', look: { skin: '#4a2f1d', hair: 'short', hairColor: '#111', top: '#a8cf3a', bottom: '#2b2b2b', bottomType: 'pants' } },
  librarian: { name: 'Mrs. Agyeman', role: 'Librarian', look: { skin: '#5a3a24', hair: 'duku', hairColor: '#7a1f2b', top: '#7a1f2b', bottom: '#d9a441', bottomType: 'dress', female: true, glasses: true } },
  nurse: { name: 'Nurse Adjoa', role: 'Natembea Health Centre', look: { skin: '#6b4429', hair: 'bun', hairColor: '#111', top: '#ffffff', bottom: '#ffffff', bottomType: 'dress', female: true } },
  nana: { name: 'Nana Kwaku Addo', role: 'Berekuso Elder', look: { skin: '#3f2817', hair: 'bald', hairColor: '#ddd', top: '#d9a441', bottom: '#d9a441', bottomType: 'cloth', kente: true } },
  madamComfort: { name: 'Madam Comfort', role: 'Teacher, Berekuso Basic School', look: { skin: '#5a3a24', hair: 'duku', hairColor: '#2e8b57', top: '#2e8b57', bottom: '#2e8b57', bottomType: 'dress', female: true } },
  akos: { name: 'Auntie Akos', role: 'Chop Bar Owner', look: { skin: '#4a2f1d', hair: 'duku', hairColor: '#e67e22', top: '#e67e22', bottom: '#8e44ad', bottomType: 'dress', female: true } },
  jerome: { name: 'Jerome Asante', role: 'Classmate', look: { skin: '#4a2f1d', hair: 'afro', hairColor: '#111', top: '#111111', bottom: '#3b5b7a', bottomType: 'pants', cap: false } },
  mum: { name: 'Mum', role: 'On the phone', look: { skin: '#5a3a24', hair: 'duku', hairColor: '#c0392b', top: '#c0392b', bottom: '#c0392b', bottomType: 'dress', female: true } },
  investor: { name: 'Mrs. Lamptey', role: 'Angel Investor', look: { skin: '#6b4429', hair: 'braids', hairColor: '#222', top: '#222831', bottom: '#222831', bottomType: 'skirt', female: true, glasses: true } },
  coach: { name: 'Coach Amankwah', role: 'Sports Coordinator', look: { skin: '#3f2817', hair: 'short', hairColor: '#111', top: '#1f6fb5', bottom: '#1f6fb5', bottomType: 'shorts' } },
  manager: { name: 'Mr. Selasi Dzidzor', role: 'CTO, TechHub Africa', look: { skin: '#4a2f1d', hair: 'short', hairColor: '#111', top: '#ffffff', bottom: '#222', bottomType: 'pants', tie: '#1f5f8b' } },
};
// gender-dependent companions
function companions(gender) {
  if (gender === 'female') return {
    roommate: { name: 'Wanjiru Kamau', role: 'Roommate, from Nairobi', look: { skin: '#5a3a24', hair: 'braids', hairColor: '#111', top: '#16a085', bottom: '#2b2b2b', bottomType: 'pants', female: true } },
    buddy: { name: 'Akosua Frimpong', role: 'Third-year Peer Mentor', look: { skin: '#6b4429', hair: 'puff', hairColor: '#111', top: '#8e44ad', bottom: '#f0e6c8', bottomType: 'skirt', female: true } },
  };
  return {
    roommate: { name: 'Chidi Okafor', role: 'Roommate, from Lagos', look: { skin: '#5a3a24', hair: 'short', hairColor: '#111', top: '#16a085', bottom: '#2b2b2b', bottomType: 'pants' } },
    buddy: { name: 'Yaw Boateng', role: 'Third-year Peer Mentor', look: { skin: '#4a2f1d', hair: 'afro', hairColor: '#111', top: '#8e44ad', bottom: '#f0e6c8', bottomType: 'shorts' } },
  };
}

// ---- ambient NPC lines by role
const LINES = {
  student: [
    'Charley, this assignment dey burst my head paa.',
    'Have you done the reading for Leadership? Dr. Owusu will call on someone…',
    'The Wi-Fi in the library is the only thing keeping me alive.',
    'Are you going down to Accra this weekend?',
    'Jollof at Akorno today is actually fire. Go before it finishes!',
    'I pulled an all-nighter at the Fab Lab. Don\'t talk to me.',
    'Did you see the view from the hill this morning? You could see all of Accra.',
    'Harmattan has started. My lips are cracking, chale.',
    'I\'m thinking of starting a business selling snacks in the halls.',
    'Calculus quiz on Wednesday. Pray for me.',
    'Remember the Honor Code, eh. Sign it, live it.',
    'My internship application is due Friday. I need someone to read my CV.',
    'The trotro from Kwabenya took forever today.',
    'Are you coming for the football match on Saturday?',
    'Group project meeting at 8pm in the Hive. Don\'t be late!',
    'I miss my mum\'s cooking. Akorno is good, but…',
    'Someone said there\'s a hackathon at the EISC next month.',
    'The sunset from Founders Plaza is unreal.',
    'Wo ho te sɛn? You good?',
    'I\'m from Kigali. Ghana is warm, but the people are warmer!',
    'Naija no dey carry last! I\'m from Abuja, by the way.',
    'Kenya represent! The matatus at home have nothing on these trotros.',
  ],
  lecturer: [
    'Office hours are Tuesday at 2. Come if you\'re stuck, that\'s what they\'re for.',
    'Good morning! Remember: ethics first, then everything else.',
    'Don\'t just memorise. Ask "why?"',
    'Have you started your project? Start early, iterate often.',
    'We\'re proud of how our students serve the Berekuso community.',
  ],
  villager: [
    'Maakye! Good morning, my child.',
    'You be Ashesi student? We are proud of you people.',
    'Ashesi brought good things to Berekuso: the road, jobs, and the young ones.',
    'Come and buy some fresh mangoes, they are sweet paa.',
    'The Ohum festival will be big this year. You must come!',
    'My son wants to go to Ashesi. He studies every night.',
    'Ɛte sɛn? How is school?',
    'The rains were good this year. The maize is growing well.',
    'Careful on the hill road, the drivers are fast.',
  ],
  kid: ['Ashesi! Ashesi! Hi!', 'Do you know how to play football?', 'Teach me computer!', 'Obroni? No, you are not obroni!'],
  accra: [
    'Pure water! Pure water! One cedi!',
    'Kelewele ɛyɛ dɛ! Sweet kelewele!',
    'Sister/Brother, come and buy, I will give you good price.',
    'Charley, the traffic at Circle today ehh…',
    'Accra is moving fast. Everyday new building.',
    'Ei, you dey go Madina? Take the trotro over there.',
    'Akwaaba to Accra! Enjoy yourself.',
    'Are you a student? Study hard, Ghana needs you.',
    'Chale, Black Stars go win next time, wait and see.',
    'My shop sells the best ankara in Makola, come and see!',
  ],
  mate: ['Madina! Madina! Madina! One more!', 'Circle! Circle! Kwame Nkrumah!', 'Kwabenya! Atomic! Let\'s go!', 'Accra! Accra! Accra!'],
  customer: {
    tro: ['A trotro tracking app? Ei, I would use it every day. Waiting at Kwabenya is pain.', 'If it shows the price too, I\'ll download it.', 'Make sure it works offline, data is expensive.'],
    farm: ['Fresh produce from Berekuso delivered to the hall? I would pay for that!', 'If it\'s cheaper than the market, count me in.', 'My mum would love farm-fresh tomatoes delivered.'],
    solar: ['Solar charging? Light goes off often here, my phone always dies.', 'If it is cheap, the whole village will use it.', 'Can it also charge my torchlight? Then I\'m in.'],
  },
};
const TROTRO_SLOGANS = ['GOD DEY', 'NO CONDITION IS PERMANENT', 'SEA NEVER DRY', 'FEAR WOMEN', 'NYAME NE HENE', 'ONYAME BEKYERE', 'BLESSED', 'SHALOM', 'LIFE IS WAR', 'NO TIME TO CHECK TIME'];
