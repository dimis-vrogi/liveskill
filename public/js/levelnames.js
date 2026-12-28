/* What the three levels are called on each skill. The meaning is the same everywhere: 1 with help, 2 without help, 3 shows others.
   The employer can write other names for a skill (skills.levels). A skill without names of its own uses the general ones. */
import { LEVELS } from './content.js';
import { EXTRA } from './extra.js';

/* key: three in Greek, then three in English */
const N = `
p1 Ενημέρωση προόδου|Σύνταξη προγράμματος|Καθοδήγηση στον προγραμματισμό / Updates progress|Builds the schedule|Coaches other planners
p2 Καταγραφή κόστους|Έλεγχος προϋπολογισμού|Καθοδήγηση στα κόστη / Records costs|Controls the budget|Coaches on costs
p3 Σύνταξη επιστολών|Διαχείριση σύμβασης|Καθοδήγηση στις συμβάσεις / Drafts letters|Runs the contract|Coaches on contracts
p4 Ημερήσια αναφορά|Επίβλεψη εργασιών|Εκπαίδευση επιβλεπόντων / Writes daily reports|Supervises the works|Trains supervisors
p5 Συμπλήρωση εντύπων|Πλήρης επιθεώρηση|Εκπαίδευση επιθεωρητών / Fills in the forms|Inspects alone|Trains inspectors
p6 Τήρηση κανόνων|Διεξαγωγή ελέγχων|Εκπαίδευση συνεργείων / Follows the rules|Runs the checks|Trains the crews
p7 Εντοπισμός ελλείψεων|Έλεγχος μελέτης|Καθοδήγηση στις μελέτες / Spots what is missing|Reviews the design|Coaches reviewers
p8 Καταγραφή κινδύνων|Σχέδιο αντιμετώπισης|Καθοδήγηση στους κινδύνους / Lists the risks|Plans the response|Coaches on risk
p9 Αρχειοθέτηση|Διαχείριση εκδόσεων|Οργάνωση του συστήματος / Files documents|Controls versions|Sets up the system
p10 Συμμετοχή σε δοκιμές|Διεξαγωγή δοκιμών|Καθοδήγηση στην παράδοση / Assists with tests|Runs the tests|Leads handovers
c1 Τράβηγμα καλωδίων|Πλήρης όδευση|Εκπαίδευση τεχνιτών / Pulls cables|Installs the full run|Trains installers
c2 Σύνδεση γραμμών|Πλήρης πίνακας|Εκπαίδευση στους πίνακες / Connects circuits|Wires a full panel|Trains on panels
c3 Βασικοί έλεγχοι|Εύρεση και επισκευή|Καθοδήγηση σε δύσκολες βλάβες / Makes basic checks|Finds and fixes|Coaches on hard faults
c4 Χρήση οργάνων|Πλήρεις μετρήσεις|Εκπαίδευση στις μετρήσεις / Uses the meters|Measures and reports|Trains on testing
c5 Καθαρισμός φίλτρων|Πλήρης συντήρηση|Εκπαίδευση ψυκτικών / Cleans the filters|Does the full service|Trains technicians
c6 Απλές συνδέσεις|Πλήρες δίκτυο|Εκπαίδευση υδραυλικών / Makes simple joints|Fits the full system|Trains plumbers
c7 Αναγνώριση συμβόλων|Εφαρμογή στο έργο|Εξήγηση σε άλλους / Knows the symbols|Works from drawings|Explains to others
c8 Χρήση εξοπλισμού|Ασφαλής εργασία|Εκπαίδευση συνεργείου / Uses the gear|Works safely|Trains the crew
c9 Χειρισμός με επίβλεψη|Αυτόνομος χειρισμός|Εκπαίδευση χειριστών / Operates supervised|Operates alone|Trains operators
c10 Λίστα εκκρεμοτήτων|Παράδοση στον πελάτη|Καθοδήγηση παραδόσεων / Lists what is left|Hands over to the client|Leads handovers
d1 Απλές παρατηρήσεις|Πλήρης έλεγχος|Καθοδήγηση ελεγκτών / Makes simple comments|Reviews alone|Coaches reviewers
d2 Δοκιμές από παράδειγμα|Σχεδιασμός δοκιμών|Οργάνωση των δοκιμών / Tests from an example|Designs the tests|Sets the test strategy
d3 Αναπαραγωγή σφάλματος|Εύρεση αιτίας|Καθοδήγηση σε δύσκολα / Reproduces the bug|Finds the cause|Coaches on hard bugs
d4 Καταγραφή αναγκών|Πλήρης προδιαγραφή|Καθοδήγηση συντακτών / Notes the needs|Writes the full spec|Coaches writers
d5 Τήρηση βημάτων|Πλήρης διάθεση|Οργάνωση διαθέσεων / Follows the steps|Releases alone|Sets up releases
d6 Εκτίμηση μικρών εργασιών|Εκτίμηση έργου|Καθοδήγηση στις εκτιμήσεις / Estimates small tasks|Estimates a project|Coaches on estimates
d7 Τήρηση κανόνων|Προστασία συστήματος|Εκπαίδευση ομάδας / Follows the rules|Secures the system|Trains the team
d8 Παρουσίαση ενός μέρους|Πλήρης παρουσίαση|Προετοιμασία άλλων / Presents a part|Presents alone|Prepares others
d9 Έτοιμες αναφορές|Δικές του αναλύσεις|Καθοδήγηση στα στοιχεία / Runs ready reports|Builds own analyses|Coaches on data
d10 Απλά αιτήματα|Δύσκολα αιτήματα|Εκπαίδευση υποστήριξης / Handles simple requests|Handles hard requests|Trains support
h1 Καλωσόρισμα|Πλήρης υποδοχή|Εκπαίδευση υποδοχής / Greets guests|Runs the welcome|Trains the front desk
h2 Βοηθός σερβιτόρου|Δικό του πόστο|Εκπαίδευση σέρβις / Assists the waiter|Runs a section|Trains waiters
h3 Τήρηση κανόνων|Έλεγχοι και αρχείο|Εκπαίδευση κουζίνας / Follows the rules|Checks and records|Trains the kitchen
h4 Προετοιμασία υλικών|Δικό του πόστο|Εκπαίδευση μαγείρων / Preps ingredients|Runs a station|Trains cooks
h5 Βασικά ροφήματα|Πλήρης κατάλογος|Εκπαίδευση barista / Makes the basics|Makes the full menu|Trains baristas
h6 Καθαρισμός με λίστα|Έτοιμο δωμάτιο|Έλεγχος και εκπαίδευση / Cleans by the list|Readies the room|Checks and trains
h7 Καταχώριση κράτησης|Διαχείριση πληρότητας|Καθοδήγηση στις κρατήσεις / Enters bookings|Manages occupancy|Coaches on bookings
h8 Ακρόαση και καταγραφή|Επίλυση παραπόνου|Καθοδήγηση σε δύσκολα / Listens and notes|Solves the complaint|Coaches on hard cases
h9 Χειρισμός ταμείου|Κλείσιμο ημέρας|Εκπαίδευση στο ταμείο / Works the till|Closes the day|Trains on the till
r1 Βοήθεια στον πελάτη|Ολοκλήρωση πώλησης|Εκπαίδευση πωλητών / Helps customers|Closes the sale|Trains sellers
r2 Απλές πληρωμές|Κλείσιμο ταμείου|Εκπαίδευση ταμείων / Takes payments|Closes the till|Trains cashiers
r3 Καταμέτρηση ραφιού|Παραγγελία αποθέματος|Καθοδήγηση στο απόθεμα / Counts the shelf|Orders the stock|Coaches on stock
r4 Τακτοποίηση ραφιού|Στήσιμο βιτρίνας|Καθοδήγηση παρουσίασης / Tidies the shelf|Builds the window|Leads the display
r5 Βασικά προϊόντα|Όλη η γκάμα|Εκπαίδευση στα προϊόντα / Knows the basics|Knows the full range|Trains on products
r6 Απλή επιστροφή|Επίλυση παραπόνου|Καθοδήγηση σε δύσκολα / Handles simple returns|Solves complaints|Coaches on hard cases
r7 Ενημέρωση προϊόντων|Διαχείριση καταστήματος|Οργάνωση καταστήματος / Updates products|Runs the shop|Sets up the shop
r8 Τήρηση λίστας|Άνοιγμα και κλείσιμο|Εκπαίδευση βάρδιας / Follows the list|Opens and closes alone|Trains the shift
m1 Χειρισμός με επίβλεψη|Αυτόνομος χειρισμός|Εκπαίδευση χειριστών / Operates supervised|Operates alone|Trains operators
m2 Βοήθεια στην αλλαγή|Πλήρης ρύθμιση|Εκπαίδευση στη ρύθμιση / Assists changeovers|Sets up alone|Trains on set-up
m3 Μέτρηση δειγμάτων|Απόφαση για παρτίδα|Εκπαίδευση ελεγκτών / Measures samples|Decides on a batch|Trains checkers
m4 Καθαρισμός και λίπανση|Πλήρης συντήρηση|Εκπαίδευση συντηρητών / Cleans and greases|Does the full service|Trains maintainers
m5 Αναγνώριση συμβόλων|Παραγωγή από σχέδιο|Εξήγηση σε άλλους / Knows the symbols|Works from drawings|Explains to others
m6 Τήρηση κανόνων|Διεξαγωγή ελέγχων|Εκπαίδευση βάρδιας / Follows the rules|Runs the checks|Trains the shift
m7 Τάξη στη θέση του|Έλεγχος χώρου|Καθοδήγηση στο 5S / Keeps own station|Audits the area|Leads 5S
m8 Ενημέρωση πλάνου|Σύνταξη πλάνου|Καθοδήγηση στο πλάνο / Updates the plan|Builds the plan|Coaches planners
l1 Καταμέτρηση παραλαβής|Πλήρης έλεγχος|Εκπαίδευση παραλαβής / Counts deliveries|Checks and signs|Trains receivers
l2 Συλλογή με λίστα|Αυτόνομη συλλογή|Εκπαίδευση συλλεκτών / Picks by the list|Picks alone|Trains pickers
l3 Οδήγηση με επίβλεψη|Αυτόνομη οδήγηση|Εκπαίδευση χειριστών / Drives supervised|Drives alone|Trains drivers
l4 Βοήθεια στη φόρτωση|Ασφάλιση φορτίου|Εκπαίδευση φορτωτών / Assists loading|Secures the load|Trains loaders
l5 Καταμέτρηση|Εύρεση διαφορών|Οργάνωση απογραφής / Counts stock|Resolves differences|Leads the count
l6 Έτοιμο δρομολόγιο|Σχεδιασμός διαδρομών|Καθοδήγηση στα δρομολόγια / Uses a ready route|Plans the routes|Coaches planners
l7 Συμπλήρωση εντύπων|Πλήρης φάκελος|Εκπαίδευση στα έγγραφα / Fills in the forms|Prepares the full file|Trains on paperwork
l8 Παράδοση με συνάδελφο|Αυτόνομη παράδοση|Εκπαίδευση διανομέων / Delivers with a colleague|Delivers alone|Trains drivers
k1 Καλωσόρισμα|Πλήρης υποδοχή|Εκπαίδευση υποδοχής / Greets patients|Runs the reception|Trains the reception
k2 Τήρηση κανόνων|Έλεγχοι και αρχείο|Εκπαίδευση προσωπικού / Follows the rules|Checks and records|Trains the staff
k3 Καθαρισμός εργαλείων|Πλήρης κύκλος|Εκπαίδευση στην αποστείρωση / Cleans instruments|Runs the full cycle|Trains on sterilising
k4 Καταχώριση στοιχείων|Πλήρης φάκελος|Οργάνωση αρχείου / Enters details|Keeps full records|Organises the archive
k5 Απλή ενημέρωση|Δύσκολη συζήτηση|Καθοδήγηση άλλων / Gives simple updates|Handles hard talks|Coaches others
k6 Κλείσιμο ραντεβού|Πρόγραμμα εβδομάδας|Οργάνωση προγράμματος / Books appointments|Runs the weekly rota|Organises the rota
k7 Γνώση διαδικασίας|Αυτόνομη αντίδραση|Εκπαίδευση ομάδας / Knows the procedure|Responds alone|Trains the team
k8 Καταμέτρηση υλικών|Παραγγελία υλικών|Οργάνωση αποθήκης / Counts supplies|Orders supplies|Organises the store
a1 Απλά παραστατικά|Όλα τα παραστατικά|Έλεγχος και εκπαίδευση / Posts simple documents|Posts everything|Checks and trains
a2 Συλλογή στοιχείων|Πλήρης μισθοδοσία|Καθοδήγηση στη μισθοδοσία / Collects the data|Runs the payroll|Coaches on payroll
a3 Προετοιμασία στοιχείων|Υποβολή δήλωσης|Έλεγχος και εκπαίδευση / Prepares the figures|Files the return|Checks and trains
a4 Αντιπαραβολή κινήσεων|Επίλυση διαφορών|Εκπαίδευση στις συμφωνίες / Matches entries|Resolves differences|Trains on reconciling
a5 Τήρηση λίστας|Πλήρες κλείσιμο|Οργάνωση κλεισίματος / Follows the list|Closes the month|Leads the close
a6 Έτοιμο πρότυπο|Σύνταξη και σχόλια|Καθοδήγηση στις αναφορές / Fills the template|Writes and explains|Coaches on reports
a7 Βασικοί τύποι|Δικά του μοντέλα|Εκπαίδευση στο Excel / Uses basic formulas|Builds own models|Trains on Excel
a8 Απλά ερωτήματα|Δικοί του πελάτες|Καθοδήγηση άλλων / Answers simple questions|Looks after clients|Coaches others
e1 Έτοιμο σχέδιο|Δικό του μάθημα|Καθοδήγηση συναδέλφων / Uses a ready plan|Plans own lessons|Coaches colleagues
e2 Μέρος του μαθήματος|Ολόκληρο μάθημα|Καθοδήγηση νέων / Teaches a part|Teaches the lesson|Mentors new teachers
e3 Διόρθωση με οδηγό|Σχεδιασμός αξιολόγησης|Καθοδήγηση στη βαθμολόγηση / Marks with a guide|Designs assessments|Coaches on marking
e4 Τήρηση κανόνων|Ήρεμη τάξη|Καθοδήγηση σε δύσκολα / Applies the rules|Runs a calm class|Coaches on hard classes
e5 Απλή ενημέρωση|Δύσκολη συνάντηση|Καθοδήγηση άλλων / Gives simple updates|Leads hard meetings|Coaches others
e6 Έτοιμο υλικό|Δικό του υλικό|Εκπαίδευση συναδέλφων / Uses ready material|Makes own material|Trains colleagues
e7 Μικρές προσαρμογές|Σχέδιο για τον μαθητή|Καθοδήγηση συναδέλφων / Makes small changes|Plans for the student|Coaches colleagues
e8 Βοήθεια στη δράση|Οργάνωση δράσης|Καθοδήγηση διοργανωτών / Helps out|Organises alone|Coaches organisers
g1 Κείμενο με οδηγίες|Τελικό κείμενο|Επιμέλεια και καθοδήγηση / Writes from a brief|Writes final copy|Edits and coaches
g2 Χρήση προτύπων|Δικό του σχέδιο|Καλλιτεχνική επιμέλεια / Uses templates|Creates own designs|Directs the design
g3 Προγραμματισμός αναρτήσεων|Διαχείριση καναλιού|Στρατηγική και καθοδήγηση / Schedules posts|Runs the channel|Leads the strategy
g4 Στήσιμο με οδηγίες|Διαχείριση καμπάνιας|Στρατηγική και καθοδήγηση / Sets up from a brief|Runs the campaign|Leads the strategy
g5 Συλλογή αριθμών|Συμπεράσματα|Καθοδήγηση στα στοιχεία / Collects the numbers|Draws conclusions|Coaches on data
g6 Βοήθεια στη λήψη|Λήψη και μοντάζ|Σκηνοθετική καθοδήγηση / Assists the shoot|Shoots and edits|Directs the shoot
g7 Βασικές διορθώσεις|Πλάνο για το site|Στρατηγική και καθοδήγηση / Makes basic fixes|Plans for the site|Leads the strategy
g8 Παρουσίαση ενός μέρους|Πλήρης παρουσίαση|Προετοιμασία άλλων / Presents a part|Pitches alone|Prepares others
f1 Καθαρισμός με λίστα|Πλήρης χώρος|Έλεγχος και εκπαίδευση / Cleans by the list|Does the full area|Checks and trains
f2 Χρήση με οδηγίες|Ασφαλής επιλογή|Εκπαίδευση συνεργείου / Uses as shown|Picks the right one|Trains the crew
f3 Έλεγχος με λίστα|Πλήρης αναφορά|Εκπαίδευση επιθεωρητών / Checks by the list|Reports in full|Trains inspectors
f4 Απλές επισκευές|Οι περισσότερες βλάβες|Εκπαίδευση τεχνιτών / Does simple repairs|Fixes most faults|Trains others
f5 Κλείσιμο ραντεβού|Συντονισμός έργου|Καθοδήγηση συντονιστών / Books the crew|Runs the job|Coaches coordinators
f6 Απλά αιτήματα|Επίλυση διαφωνιών|Καθοδήγηση άλλων / Handles requests|Settles disputes|Coaches others
f7 Βοήθεια στην επίσκεψη|Αυτόνομη παρουσίαση|Εκπαίδευση συμβούλων / Assists viewings|Shows alone|Trains agents
f8 Συμπλήρωση εντύπων|Πλήρες μισθωτήριο|Έλεγχος και εκπαίδευση / Fills in the forms|Prepares the lease|Checks and trains
o1 Απλά αιτήματα|Δύσκολα αιτήματα|Εκπαίδευση συναδέλφων / Handles simple requests|Handles hard requests|Trains colleagues
o2 Έλεγχος με λίστα|Αυτόνομος έλεγχος|Εκπαίδευση ελεγκτών / Checks by the list|Checks alone|Trains checkers
o3 Τήρηση κανόνων|Διεξαγωγή ελέγχων|Εκπαίδευση ομάδας / Follows the rules|Runs the checks|Trains the team
o4 Χρήση με επίβλεψη|Αυτόνομη χρήση|Εκπαίδευση χειριστών / Uses it supervised|Uses it alone|Trains users
o5 Καταγραφή αναγκών|Πλήρης παραγγελία|Διαπραγμάτευση και καθοδήγηση / Notes what is needed|Places the orders|Negotiates and coaches
o6 Καταχώριση στοιχείων|Πλήρης αναφορά|Οργάνωση αρχείου / Enters the data|Writes the report|Organises the records
o7 Βοήθεια σε νέους|Αυτόνομη εκπαίδευση|Οργάνωση εκπαίδευσης / Helps newcomers|Trains alone|Runs the training
s1 Πρόταση ιδεών|Ανάληψη δράσης|Παρακίνηση άλλων / Suggests ideas|Acts without being asked|Inspires others
s2 Συνέπεια|Αξιοπιστία σε δύσκολα|Παράδειγμα για άλλους / Keeps to the agreement|Reliable under pressure|Sets the example
s3 Οργάνωση της ημέρας|Οργάνωση έργου|Οργάνωση ομάδας / Plans own day|Plans a project|Organises a team
s4 Καθαρή ενημέρωση|Δύσκολες συζητήσεις|Καθοδήγηση άλλων / Gives clear updates|Handles hard talks|Coaches others
s5 Ακρόαση σχολίων|Εφαρμογή σχολίων|Καλλιέργεια διαλόγου / Listens to feedback|Acts on feedback|Builds the habit in others
s6 Εντοπισμός προβλήματος|Εύρεση λύσης|Καθοδήγηση άλλων / Spots the problem|Finds the solution|Coaches others
x1 Προβολή μοντέλου|Επίλυση συγκρούσεων|Καθοδήγηση στο BIM / Reads the model|Resolves clashes|Leads BIM
x2 Συλλογή στοιχείων|Πλήρης απαίτηση|Καθοδήγηση στις απαιτήσεις / Collects evidence|Builds the claim|Coaches on claims
x3 Συλλογή τιμών|Πλήρης προσφορά|Καθοδήγηση προσφορών / Collects prices|Prepares the tender|Leads tenders
x4 Συλλογή εγγράφων|Τεκμηρίωση κριτηρίων|Καθοδήγηση πιστοποίησης / Collects documents|Proves the criteria|Leads certification
x5 Προετοιμασία φακέλου|Υποβολή και παρακολούθηση|Καθοδήγηση στις άδειες / Prepares the file|Files and follows up|Coaches on permits
x6 Εντοπισμός συγκρούσεων|Συντονισμός συνεργείων|Καθοδήγηση συντονιστών / Spots clashes|Coordinates the trades|Coaches coordinators
y1 Τοποθέτηση βάσεων|Πλήρες σύστημα|Εκπαίδευση συνεργείου / Fits the frames|Installs the system|Trains the crew
y2 Βοήθεια στην τοποθέτηση|Πλήρης εγκατάσταση|Εκπαίδευση τεχνικών / Assists the fitting|Installs and tests|Trains technicians
y3 Βοήθεια στην τοποθέτηση|Εγκατάσταση και ρύθμιση|Εκπαίδευση τεχνικών / Assists the fitting|Installs and sets up|Trains technicians
y4 Έλεγχος με λίστα|Πλάνο συντήρησης|Οργάνωση συντήρησης / Checks by the list|Runs the plan|Organises maintenance
y5 Τοποθέτηση ανιχνευτών|Πλήρης εγκατάσταση|Εκπαίδευση τεχνικών / Fits detectors|Installs and tests|Trains technicians
y6 Βασικές συνδέσεις|Προγραμματισμός συστήματος|Εκπαίδευση τεχνικών / Makes basic connections|Programs the system|Trains technicians
z1 Βασικοί έλεγχοι|Προσβάσιμη σχεδίαση|Καθοδήγηση ομάδας / Makes basic checks|Builds accessibly|Coaches the team
z2 Απλές εργασίες|Έλεγχος αποτελεσμάτων|Καθοδήγηση ομάδας / Uses it for simple tasks|Checks the results|Coaches the team
z3 Αλλαγές με οδηγίες|Δική του υποδομή|Σχεδιασμός και καθοδήγηση / Changes as instructed|Runs the infrastructure|Designs and coaches
z4 Χρήση έτοιμων στοιχείων|Πλήρης οθόνη|Καθοδήγηση σχεδιαστών / Uses ready parts|Designs full screens|Coaches designers
z5 Μέτρηση ταχύτητας|Βελτίωση ταχύτητας|Καθοδήγηση ομάδας / Measures speed|Makes it faster|Coaches the team
H1 Γνώση αλλεργιογόνων|Ασφαλές μενού|Εκπαίδευση προσωπικού / Knows the allergens|Plans safe menus|Trains the staff
H2 Βοήθεια στο στήσιμο|Οργάνωση εκδήλωσης|Καθοδήγηση διοργανωτών / Helps set up|Runs the event|Coaches organisers
H3 Έτοιμες απαντήσεις|Δύσκολες κριτικές|Καθοδήγηση άλλων / Uses ready replies|Answers hard reviews|Coaches others
R1 Έτοιμες αναρτήσεις|Διαχείριση καναλιού|Στρατηγική και καθοδήγηση / Posts ready content|Runs the channel|Leads the strategy
R2 Τήρηση κανόνων|Έλεγχος απωλειών|Εκπαίδευση προσωπικού / Follows the rules|Tracks losses|Trains the staff
M1 Αλλαγή τιμών|Δικό του πρόγραμμα|Εκπαίδευση χειριστών / Edits values|Writes programs|Trains operators
M2 Πρόταση βελτίωσης|Εφαρμογή βελτίωσης|Καθοδήγηση ομάδας / Suggests changes|Makes the change|Leads improvement
M3 Απλές ραφές|Όλες οι θέσεις|Εκπαίδευση συγκολλητών / Welds simple seams|Welds all positions|Trains welders
L1 Γνώση σημάνσεων|Πλήρης προετοιμασία|Εκπαίδευση προσωπικού / Knows the labels|Prepares the load|Trains the staff
L2 Βασικές κινήσεις|Όλες οι λειτουργίες|Εκπαίδευση χρηστών / Makes basic entries|Uses every function|Trains users
L3 Καταγραφή θερμοκρασίας|Διαχείριση αποκλίσεων|Εκπαίδευση προσωπικού / Logs temperatures|Handles deviations|Trains the staff
K1 Βασική καταχώριση|Πλήρης χρήση|Εκπαίδευση χρηστών / Makes basic entries|Uses it fully|Trains users
K2 Βοήθεια στη σύνδεση|Διεξαγωγή συνεδρίας|Εκπαίδευση προσωπικού / Helps connect|Runs the session|Trains the staff
A1 Χρήση αυτοματισμών|Φτιάξιμο αυτοματισμών|Εκπαίδευση γραφείου / Uses automations|Builds automations|Trains the office
A2 Συλλογή εγγράφων|Συνεργασία με ελεγκτές|Καθοδήγηση ελέγχου / Collects documents|Works with auditors|Leads the audit
A3 Ενημέρωση προβλέψεων|Σύνταξη προϋπολογισμού|Καθοδήγηση στον προγραμματισμό / Updates forecasts|Builds the budget|Coaches on planning
E1 Έτοιμα παραδείγματα|Δικό του υλικό με AI|Εκπαίδευση συναδέλφων / Uses ready examples|Makes own AI material|Trains colleagues
E2 Χρήση πλατφόρμας|Αυτόνομο μάθημα|Εκπαίδευση συναδέλφων / Uses the platform|Teaches alone|Trains colleagues
G1 Απλές εικόνες και κείμενα|Έτοιμο για πελάτη|Καθοδήγηση ομάδας / Makes simple drafts|Makes client-ready work|Coaches the team
G2 Αποστολή από πρότυπο|Διαχείριση καμπάνιας|Στρατηγική και καθοδήγηση / Sends from a template|Runs the campaign|Leads the strategy
G3 Εύρεση συνεργατών|Διαχείριση συνεργασίας|Στρατηγική και καθοδήγηση / Finds partners|Runs the partnership|Leads the strategy
F1 Βοήθεια στην άφιξη|Διαχείριση καταλύματος|Καθοδήγηση διαχειριστών / Helps with check-in|Runs the listing|Coaches hosts
F2 Καταγραφή κατανάλωσης|Πρόταση εξοικονόμησης|Καθοδήγηση στην ενέργεια / Logs consumption|Finds savings|Coaches on energy`;
export const NAMES = Object.fromEntries(N.trim().split('\n').map(l => { const at = l.indexOf(' '), [el, en] = l.slice(at + 1).split(' / ').map(x => x.split('|')); return [l.slice(0, at), el.map((x, i) => [x, en[i]])]; }));
for (const s of Object.values(EXTRA).flat()) NAMES[s.key] = s.levels;

/* the ready names of a skill, without what the employer wrote */
export const readyNames = key => NAMES[key] || LEVELS.slice(1);
/* all four, from 0 to 3, as [Greek, English]. s: { key, levels } */
export const levelNames = s => [LEVELS[0], ...readyNames(s?.key).map((x, i) => s?.levels?.[i] || x)];
