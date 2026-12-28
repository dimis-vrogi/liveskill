/* Everything LiveSkill says about skills, in Greek and English: ['ελληνικά', 'English'].
   A new company starts from the list of its type and can change it afterwards.
   Both the website (browser) and the server read this file. */

import { SECTORS } from './sectors.js';
import { flat } from './words.js';

export const LEVELS = [['Χωρίς εμπειρία', 'No experience'], ['Αρχάριος', 'Beginner'], ['Ικανός', 'Skilled'], ['Ειδικός', 'Expert']];
/* what a level means, whatever it is called on a skill (see levelnames.js) */
export const MEANS = [['δεν το έχει κάνει ακόμα', 'not done yet', 'δεν το έχεις κάνει ακόμα'], ['με βοήθεια', 'with help'], ['χωρίς βοήθεια', 'works alone'], ['το διδάσκει', 'can teach it', 'το διδάσκεις']];

/* The six skills that every kind of company shares */
export const SHARED = [
  { id: 's1', name: ['Πρωτοβουλία', 'Initiative'], good: ['Πρότεινες μια βελτίωση και την έκανες', 'You suggested an improvement and made it'] },
  { id: 's2', name: ['Επαγγελματισμός', 'Professionalism'], good: ['Κράτησες ό,τι συμφώνησες για έναν μήνα', 'You kept every agreement for a month'] },
  { id: 's3', name: ['Οργάνωση', 'Organisation'], good: ['Ετοίμασες υλικά και πρόγραμμα από πριν', 'You prepared materials and schedule ahead'] },
  { id: 's4', name: ['Επικοινωνία', 'Communication'], good: ['Έκανες την ενημέρωση της ομάδας ή του πελάτη', 'You ran the team or customer briefing'] },
  { id: 's5', name: ['Αποδοχή σχολίων', 'Taking feedback'], good: ['Άλλαξες κάτι μετά από σχόλιο συναδέλφου', 'You changed something after a colleague’s comment'] },
  { id: 's6', name: ['Επίλυση προβλημάτων', 'Problem solving'], good: ['Βρήκες λύση χωρίς να σταματήσει η δουλειά', 'You found a fix without stopping the job'] },
];

const SITE = ['Στο εργοτάξιο μόνο με μέσα προστασίας και αφού ενημερωθείς για τους κινδύνους της ημέρας.', 'On site only with protective gear, and after you hear about the day’s hazards.'];
const POWER_OFF = ['Πάντα με κομμένο ρεύμα και με αδειούχο ηλεκτρολόγο παρόντα.', 'Always with the power off and a licensed electrician present.'];

export const TYPES = {
  pm: {
    name: ['Διαχείριση έργων και κατασκευών', 'Project and construction management'], short: ['Διαχείριση έργων', 'Project management'],
    usual: ['Αναφορά, έγγραφο ή φωτογραφία από το έργο', 'Report, document or photo from the project'],
    confirms: ['Διευθυντής έργου ή έμπειρος μηχανικός', 'Project manager or senior engineer'],
    remind: ['Email ή κινητό', 'Email or phone'],
    audit: ['ISO 9001, παράγραφος 7.2', 'ISO 9001, clause 7.2'],
    skills: [
      { id: 'p1', name: ['Χρονοπρογραμματισμός', 'Planning and scheduling'], good: ['Ενημερωμένο πρόγραμμα με την κρίσιμη διαδρομή', 'Updated schedule with its critical path'] },
      { id: 'p2', name: ['Έλεγχος κόστους', 'Cost control'], good: ['Μηνιαία αναφορά κόστους με τις αποκλίσεις', 'Monthly cost report with the variances'] },
      { id: 'p3', name: ['Διαχείριση συμβάσεων', 'Contract administration'], good: ['Επιστολή που δείχνει τον σωστό όρο της σύμβασης', 'Letter that points to the right contract clause'] },
      { id: 'p4', name: ['Επίβλεψη εργοταξίου', 'Site supervision'], good: ['Ημερήσια αναφορά με φωτογραφίες', 'Daily site report with photos'], safe: SITE },
      { id: 'p5', name: ['Έλεγχος ποιότητας', 'Quality control'], good: ['Έντυπο επιθεώρησης ή μη συμμόρφωση που έκλεισε', 'Inspection form, or a non-conformity that was closed'], safe: SITE },
      { id: 'p6', name: ['Ασφάλεια εργοταξίου', 'Site safety'], good: ['Έλεγχος ασφάλειας με τις ενέργειες που ακολούθησαν', 'Safety check with the actions that followed'], safe: ['Αν δεις άμεσο κίνδυνο, σταμάτα την εργασία και ειδοποίησε αμέσως τον συντονιστή ασφάλειας.', 'If you see immediate danger, stop the work and tell the safety coordinator at once.'] },
      { id: 'p7', name: ['Έλεγχος μελετών', 'Design review'], good: ['Σχέδιο ή μοντέλο με τα σχόλιά σου', 'Drawing or model with your comments'] },
      { id: 'p8', name: ['Διαχείριση κινδύνων', 'Risk management'], good: ['Μητρώο κινδύνων με υπεύθυνο για τον καθένα', 'Risk register with an owner for each risk'] },
      { id: 'p9', name: ['Διαχείριση εγγράφων', 'Document control'], good: ['Κατάλογος διαβιβάσεων με τις τελευταίες εκδόσεις', 'Transmittal log with the latest revisions'] },
      { id: 'p10', name: ['Δοκιμές και παράδοση', 'Testing and handover'], good: ['Πρωτόκολλο δοκιμής με όλες τις υπογραφές', 'Test record with every signature'] },
    ],
    kinds: [
      { id: 'doc', name: ['Αναφορά ή έγγραφο', 'Report or document'] }, { id: 'photo', name: ['Φωτογραφία', 'Photo'] }, { id: 'form', name: ['Υπογεγραμμένο έντυπο', 'Signed form'] },
      { id: 'seen', name: ['Παρατήρηση στο έργο', 'Seen on the project'] }, { id: 'msg', name: ['Μήνυμα', 'Message'] }, { id: 'other', name: ['Άλλο', 'Other'] },
    ],
    certs: [['Άδεια μηχανικού (ΤΕΕ)', 'Engineer’s licence (TEE)'], ['PMP', 'PMP'], ['Συντονιστής ασφάλειας και υγείας', 'Health and safety coordinator'],
      ['Πρώτες βοήθειες', 'First aid'], ['Εργασία σε ύψος', 'Work at height'], ['Εσωτερικός επιθεωρητής ISO 9001', 'ISO 9001 internal auditor'], ['PRINCE2', 'PRINCE2']],
  },

  con: {
    name: ['Εργολάβοι και συντήρηση', 'Contractors and maintenance'], short: ['Εργολάβοι', 'Contractors'],
    usual: ['Φωτογραφία ή υπογεγραμμένο έντυπο', 'Photo or signed form'],
    confirms: ['Εργοδηγός ή έμπειρος τεχνικός', 'Foreman or senior technician'],
    remind: ['Τηλέφωνο ή email', 'Phone or email'],
    audit: ['ISO 9001, παράγραφος 7.2', 'ISO 9001, clause 7.2'],
    skills: [
      { id: 'c1', name: ['Εγκατάσταση καλωδίων', 'Cable installation'], good: ['Φωτογραφία της όδευσης πριν κλείσει ο τοίχος', 'Photo of the cable run before the wall is closed'], safe: POWER_OFF },
      { id: 'c2', name: ['Συρμάτωση πίνακα', 'Panel wiring'], good: ['Φωτογραφία του πίνακα με τη σήμανση', 'Photo of the panel with its labels'], safe: POWER_OFF },
      { id: 'c3', name: ['Εντοπισμός βλάβης', 'Fault finding'], good: ['Δελτίο εργασίας με αιτία και λύση', 'Job sheet with cause and fix'], safe: POWER_OFF },
      { id: 'c4', name: ['Μετρήσεις και δοκιμές', 'Measuring and testing'], good: ['Συμπληρωμένο έντυπο μετρήσεων', 'Completed test form'], safe: ['Μόνο με αδειούχο ηλεκτρολόγο δίπλα σου.', 'Only with a licensed electrician beside you.'] },
      { id: 'c5', name: ['Συντήρηση κλιματισμού', 'Air-conditioning service'], good: ['Δελτίο συντήρησης με υπογραφή πελάτη', 'Service sheet signed by the customer'], safe: ['Ψυκτικά ρευστά πιάνει μόνο όποιος έχει πιστοποίηση.', 'Only a certified person handles refrigerants.'] },
      { id: 'c6', name: ['Υδραυλικές συνδέσεις', 'Plumbing connections'], good: ['Φωτογραφία και δοκιμή πίεσης', 'Photo and pressure test'] },
      { id: 'c7', name: ['Ανάγνωση σχεδίων', 'Reading drawings'], good: ['Σχέδιο με σημειωμένες αλλαγές', 'Drawing with the changes marked'] },
      { id: 'c8', name: ['Εργασία σε ύψος', 'Work at height'], good: ['Λίστα ελέγχου πριν από την ανάβαση', 'Checklist before going up'], safe: ['Μόνο με μέσα προστασίας και έλεγχο πριν ανέβεις.', 'Only with protective gear and a check before you go up.'] },
      { id: 'c9', name: ['Χειρισμός ανυψωτικού', 'Lifting equipment'], good: ['Παρατήρηση από τον εργοδηγό στη δουλειά', 'Foreman’s observation on the job'], safe: ['Χειρίζεται μόνο όποιος έχει άδεια χειριστή.', 'Only a licensed operator may operate it.'] },
      { id: 'c10', name: ['Παράδοση έργου', 'Project handover'], good: ['Υπογεγραμμένο πρωτόκολλο παράδοσης', 'Signed handover form'] },
    ],
    kinds: [
      { id: 'photo', name: ['Φωτογραφία', 'Photo'] }, { id: 'form', name: ['Υπογεγραμμένο έντυπο', 'Signed form'] },
      { id: 'seen', name: ['Παρατήρηση στη δουλειά', 'Seen on the job'] }, { id: 'msg', name: ['Μήνυμα', 'Message'] }, { id: 'other', name: ['Άλλο', 'Other'] },
    ],
    certs: [['Άδεια ηλεκτρολόγου', 'Electrician’s licence'], ['Άδεια χειριστή μηχανημάτων', 'Machinery operator’s licence'], ['Ψυκτικά ρευστά (F‑gas)', 'Refrigerants (F‑gas)'],
      ['Πρώτες βοήθειες', 'First aid'], ['Εργασία σε ύψος', 'Work at height'], ['Πυρασφάλεια', 'Fire safety'], ['Άδεια μηχανικού εγκαταστάσεων', 'Mechanical installations licence']],
  },

  soft: {
    name: ['Λογισμικό και γραφείο', 'Software and office teams'], short: ['Λογισμικό', 'Software'],
    usual: ['Pull request, ticket, μήνυμα ή έγγραφο', 'Pull request, ticket, message or document'],
    confirms: ['Επικεφαλής ομάδας ή έμπειρος συνάδελφος', 'Team lead or senior colleague'],
    remind: ['Slack ή Teams', 'Slack or Teams'],
    audit: ['ISO 27001 ή ISO 9001, παράγραφος 7.2', 'ISO 27001 or ISO 9001, clause 7.2'],
    skills: [
      { id: 'd1', name: ['Έλεγχος κώδικα', 'Code review'], good: ['Pull request με τα σχόλιά σου', 'Pull request with your comments'] },
      { id: 'd2', name: ['Αυτόματες δοκιμές', 'Automated tests'], good: ['Pull request με νέες δοκιμές', 'Pull request with new tests'] },
      { id: 'd3', name: ['Διερεύνηση σφαλμάτων', 'Debugging'], good: ['Ticket με αιτία και λύση', 'Ticket with cause and fix'] },
      { id: 'd4', name: ['Σύνταξη προδιαγραφών', 'Writing specs'], good: ['Έγγραφο προδιαγραφών', 'Spec document'] },
      { id: 'd5', name: ['Διάθεση νέας έκδοσης', 'Releasing a version'], good: ['Σημειώσεις έκδοσης ή ticket', 'Release notes or ticket'] },
      { id: 'd6', name: ['Εκτίμηση χρόνου', 'Estimating time'], good: ['Ticket με εκτίμηση και πραγματικό χρόνο', 'Ticket with estimate and actual time'] },
      { id: 'd7', name: ['Ασφάλεια δεδομένων', 'Data security'], good: ['Συμπληρωμένη λίστα ελέγχου', 'Completed checklist'] },
      { id: 'd8', name: ['Παρουσίαση σε πελάτη', 'Client presentation'], good: ['Η παρουσίαση και ένα σχόλιο συναδέλφου', 'The slides and one colleague’s comment'] },
      { id: 'd9', name: ['Αναφορές και στοιχεία', 'Reporting and data'], good: ['Η αναφορά ή ο σύνδεσμός της', 'The report or its link'] },
      { id: 'd10', name: ['Υποστήριξη πελατών', 'Customer support'], good: ['Κλειστό ticket υποστήριξης', 'Closed support ticket'] },
    ],
    kinds: [
      { id: 'pr', name: ['Pull request', 'Pull request'] }, { id: 'ticket', name: ['Ticket', 'Ticket'] }, { id: 'doc', name: ['Έγγραφο', 'Document'] },
      { id: 'chat', name: ['Μήνυμα σε Slack ή Teams', 'Slack or Teams message'] }, { id: 'other', name: ['Άλλο', 'Other'] },
    ],
    certs: [['Πιστοποίηση cloud', 'Cloud certification'], ['Ασφάλεια πληροφοριών', 'Information security'], ['Πιστοποίηση λογισμικού', 'Software certification'],
      ['Διαχείριση έργου', 'Project management'], ['Εκπαίδευση GDPR', 'GDPR training'], ['Πρώτες βοήθειες', 'First aid'], ['Πυρασφάλεια', 'Fire safety']],
  },
  ...SECTORS,
};

/* The kinds of company, in the order they are offered. An unknown one becomes the first. */
export const KINDS = Object.keys(TYPES);
export const kindOf = x => KINDS.includes(x) ? x : KINDS[0];
/* the kinds with an invented team to try */
export const DEMOS = ['pm', 'con', 'soft'];
export const demoOf = x => DEMOS.includes(x) ? x : DEMOS[0];
/* what a company calls its sector: one of ours, or its own words */
export const sectorName = (type, sector) => sector ? [sector, sector] : TYPES[type].name;
const MATCH = { pm: ['διαχειριση εργ', 'κατασκευ', 'τεχνικο γραφ', 'μηχανικ', 'construction', 'project man', 'engineering', 'architect', 'αρχιτεκτ'], con: ['εργολαβ', 'ηλεκτρολογ', 'υδραυλ', 'ψυκτικ', 'συνεργει', 'συντηρησ', 'contractor', 'electric', 'plumb', 'hvac', 'maintenance'], soft: ['λογισμικ', 'προγραμματ', 'πληροφορικ', 'software', 'startup', 'it ', 'saas'] };
/* a sector in someone's own words that is really one of ours: 'ξενοδοχείο' is hospitality */
export function nearest(text) { const x = ` ${flat(text).replace(/[^\p{L}\p{N}]+/gu, ' ')} `; return text.trim().length > 2 ? KINDS.find(k => (MATCH[k] || TYPES[k].match || []).some(w => x.includes(' ' + w))) : undefined; }

/* The coach's weekly task, by the level the person is working towards */
export const TASKS = {
  1: [['Παρακολούθησε έναν συνάδελφο σε μία τέτοια δουλειά και γράψε τρία βήματα που είδες.', 'Watch a colleague do one such job and write down three steps you saw.'],
      ['Κάνε ένα μικρό κομμάτι της δουλειάς με έναν έμπειρο συνάδελφο δίπλα σου.', 'Do a small part of the job with an experienced colleague beside you.']],
  2: [['Κάνε μία τέτοια δουλειά από την αρχή ως το τέλος και ζήτα έναν έλεγχο πριν την παραδώσεις.', 'Do one such job from start to finish and ask for a check before you hand it over.'],
      ['Πριν ξεκινήσεις, γράψε τα βήματα που θα ακολουθήσεις. Στο τέλος σημείωσε τι άλλαξε.', 'Before you start, write the steps you will follow. At the end, note what changed.']],
  3: [['Δείξε σε έναν συνάδελφο πώς γίνεται και άφησέ τον να το κάνει με εσένα δίπλα του.', 'Show a colleague how it is done, then let them do it with you beside them.'],
      ['Γράψε μισή σελίδα: τα τρία λάθη που βλέπεις πιο συχνά και πώς τα αποφεύγεις.', 'Write half a page: the three mistakes you see most and how to avoid them.']],
};

/* One practice step for each ready skill, to level 1 and to level 2. It comes before the general ones above. At level 3 people teach, so the general ones fit every skill. */
const PRACTICE = {
  p1: [['Πάρε το πρόγραμμα του έργου και βρες ποιες εργασίες, αν καθυστερήσουν, πάνε πίσω την παράδοση. Δείξε τη λίστα σε όποιον το κρατά.', 'Take the project schedule and find which tasks delay the handover if they slip. Show your list to whoever keeps it.'],
    ['Κράτα εσύ το πρόγραμμα ενός τμήματος για έναν μήνα και σύγκρινε κάθε εβδομάδα τι προβλεπόταν με τι έγινε.', 'Keep the schedule of one section for a month, and every week compare what was planned with what happened.']],
  p2: [['Πάρε την τελευταία αναφορά κόστους και βρες τις τρεις μεγαλύτερες αποκλίσεις. Ρώτα όποιον τη φτιάχνει γιατί προέκυψαν.', 'Take the last cost report and find the three biggest variances. Ask whoever writes it why they came up.'],
    ['Φτιάξε εσύ την επόμενη μηνιαία αναφορά κόστους για ένα τμήμα και ζήτα έναν έλεγχο πριν φύγει.', 'Write the next monthly cost report for one section, and ask for a check before it goes out.']],
  p3: [['Διάβασε μία σύμβαση υπεργολάβου και γράψε σε μισή σελίδα τις προθεσμίες, τις πληρωμές και τις ρήτρες της.', 'Read one subcontract and write its deadlines, payments and penalties on half a page.'],
    ['Χειρίσου μία αλλαγή ή απαίτηση από την αρχή: ποιος όρος ισχύει, τι κοστίζει, τι απαντάτε. Ζήτα έναν έλεγχο πριν σταλεί.', 'Handle one variation or claim from the start: which clause applies, what it costs, what you answer. Ask for a check before it is sent.']],
  p4: [['Κάνε τον πρωινό γύρο του εργοταξίου με τον επιβλέποντα και γράψε εσύ την ημερήσια αναφορά.', 'Walk the site in the morning with the supervisor and write that day’s report yourself.'],
    ['Επίβλεψε μία εργασία από την έναρξη ως την παραλαβή και γράψε κάθε μέρα τι έγινε, με φωτογραφίες.', 'Supervise one activity from its start to its acceptance, and write what was done each day, with photos.']],
  p5: [['Κάνε μία επιθεώρηση με κάποιον έμπειρο και συμπλήρωσε εσύ το έντυπο.', 'Do one inspection with someone experienced and fill in the form yourself.'],
    ['Κάνε μία επιθεώρηση χωρίς βοήθεια και παρακολούθησε κάθε παρατήρηση μέχρι να κλείσει.', 'Do one inspection without help and follow every remark until it is closed.']],
  p6: [['Κάνε έναν έλεγχο ασφάλειας μαζί με τον συντονιστή και σημείωσε κάθε κίνδυνο που δεν είχες προσέξει.', 'Do one safety check with the coordinator and note every hazard that you had missed.'],
    ['Κάνε εσύ τον επόμενο έλεγχο ασφάλειας και δείξε τα ευρήματα στον συντονιστή πριν κλείσουν.', 'Do the next safety check yourself and show the findings to the coordinator before they are closed.']],
  p7: [['Πάρε δύο σχέδια του ίδιου χώρου, αρχιτεκτονικό και στατικό, και βρες πού δεν συμφωνούν.', 'Take two drawings of the same space, architectural and structural, and find where they disagree.'],
    ['Έλεγξε μία μελέτη πριν φτάσει στο εργοτάξιο και γράψε τα σχόλιά σου πάνω στο σχέδιο.', 'Check one design before it reaches the site, and write your comments on the drawing.']],
  p8: [['Γράψε πέντε πράγματα που μπορεί να καθυστερήσουν το έργο σας και ρώτα τον υπεύθυνό σου ποιο τον ανησυχεί περισσότερο.', 'Write five things that could delay your project, and ask your manager which one worries them most.'],
    ['Κράτα το μητρώο κινδύνων για έναν μήνα και πρότεινε ένα μέτρο για καθέναν από τους τρεις μεγαλύτερους.', 'Keep the risk register for a month and propose one measure for each of the three biggest risks.']],
  p9: [['Διάλεξε ένα σχέδιο και βρες ποια είναι η τελευταία έκδοση, ποιος την έχει πάρει και πότε.', 'Pick one drawing and find its latest revision, who has received it and when.'],
    ['Οργάνωσε τον φάκελο ενός τμήματος ώστε κάθε έγγραφο να βρίσκεται σε ένα λεπτό. Δοκίμασέ το με έναν συνάδελφο.', 'Organise the file of one section so that any document is found within a minute. Test it with a colleague.']],
  p10: [['Παρακολούθησε μία δοκιμή και κράτα εσύ το πρωτόκολλο.', 'Follow one test and keep its record yourself.'],
    ['Ετοίμασε την παράδοση ενός χώρου: εκκρεμότητες, δοκιμές, υπογραφές.', 'Prepare the handover of one space: snags, tests, signatures.']],
  c1: [['Ετοίμασε με έναν ηλεκτρολόγο την όδευση μιας καλωδίωσης και γράψε γιατί τη διάλεξε.', 'Plan one cable run with an electrician and write down why they chose that route.'],
    ['Κάνε μία εγκατάσταση από το σχέδιο ως την ετικέτα, με κομμένο ρεύμα και αδειούχο ηλεκτρολόγο παρόντα.', 'Do one installation from the drawing to the labels, with the power off and a licensed electrician present.']],
  c2: [['Βάλε ετικέτες σε έναν πίνακα από το σχέδιό του, με κομμένο ρεύμα και αδειούχο ηλεκτρολόγο δίπλα σου.', 'Label one panel from its drawing, with the power off and a licensed electrician beside you.'],
    ['Συρμάτωσε έναν μικρό πίνακα με κομμένο ρεύμα και ζήτα από αδειούχο ηλεκτρολόγο να τον ελέγξει.', 'Wire a small panel with the power off, and ask a licensed electrician to check it.']],
  c3: [['Πήγαινε σε μία βλάβη με κάποιον έμπειρο και γράψε με ποια σειρά έλεγξε τα αίτια.', 'Go to one fault with someone experienced and write the order in which they checked the causes.'],
    ['Πριν πιάσεις την επόμενη βλάβη, γράψε τρία πιθανά αίτια και πώς θα τα ελέγξεις. Δείξε τα σε αδειούχο ηλεκτρολόγο.', 'Before you start on the next fault, write three possible causes and how you will check them. Show them to a licensed electrician.']],
  c4: [['Κράτα εσύ το έντυπο στις επόμενες μετρήσεις και ρώτα ποιο αποτέλεσμα θα ήταν λάθος και γιατί.', 'Keep the form at the next measurements, and ask which result would be wrong and why.'],
    ['Κάνε τις μετρήσεις μιας εγκατάστασης με αδειούχο ηλεκτρολόγο δίπλα σου και γράψε εσύ το συμπέρασμα.', 'Take the measurements of one installation with a licensed electrician beside you, and write the conclusion yourself.']],
  c5: [['Κάνε μία συντήρηση με κάποιον έμπειρο και γράψε τους ελέγχους με τη σειρά τους.', 'Do one service with someone experienced and write the checks in their order.'],
    ['Κάνε εσύ την επόμενη συντήρηση, χωρίς να πιάσεις ψυκτικό υγρό αν δεν έχεις πιστοποίηση.', 'Do the next service yourself, without touching refrigerant unless you are certified.']],
  c6: [['Ετοίμασε τα υλικά για μία σύνδεση, δείξε τα πριν ξεκινήσετε και βοήθησε στη δοκιμή πίεσης.', 'Prepare the materials for one connection, show them before you start, and help with the pressure test.'],
    ['Κάνε μία σύνδεση χωρίς βοήθεια, δοκίμασέ τη με πίεση και βγάλε φωτογραφία το μανόμετρο.', 'Make one connection without help, test it under pressure and photograph the gauge.']],
  c7: [['Πάρε το σχέδιο της επόμενης δουλειάς και γράψε τρία πράγματα που πρέπει να ξέρει το συνεργείο.', 'Take the drawing of the next job and write three things that the crew must know.'],
    ['Εξήγησε στο συνεργείο το σχέδιο της επόμενης δουλειάς σε πέντε λεπτά.', 'Explain the drawing of the next job to the crew in five minutes.']],
  c8: [['Έλεγξε τον εξοπλισμό ύψους με κάποιον εκπαιδευμένο και γράψε τι κάνει ένα κομμάτι ακατάλληλο.', 'Check the height equipment with someone trained, and write what makes a piece unfit.'],
    ['Συμπλήρωσε εσύ τη λίστα ελέγχου πριν από την επόμενη εργασία σε ύψος και δείξε τη στον υπεύθυνο πριν ανέβει κανείς.', 'Fill in the checklist before the next job at height, and show it to the person in charge before anyone goes up.']],
  c9: [['Κάνε τον ημερήσιο έλεγχο του μηχανήματος μαζί με τον χειριστή, χωρίς να το χειριστείς.', 'Do the machine’s daily check with the operator, without operating it.'],
    ['Αν έχεις άδεια χειριστή, κάνε μία ανύψωση με σχέδιο: βάρος, διαδρομή, ποιος δίνει το σήμα.', 'If you have an operator’s licence, do one lift with a plan: weight, path, who gives the signal.']],
  c10: [['Πήγαινε σε μία παράδοση και γράψε τι ρώτησε ο πελάτης.', 'Go to one handover and write down what the client asked.'],
    ['Κάνε εσύ την επόμενη παράδοση: τι έγινε, πώς λειτουργεί, υπογραφή.', 'Do the next handover: what was done, how it works, the signature.']],
  d1: [['Διάβασε ένα pull request που έχει ήδη ελεγχθεί και σύγκρινε τα σχόλιά σου με του ελεγκτή.', 'Read a pull request that was already reviewed, and compare your comments with the reviewer’s.'],
    ['Έλεγξε δύο pull requests και γράψε σε κάθε σχόλιο και τον λόγο.', 'Review two pull requests and give the reason with every comment.']],
  d2: [['Γράψε μία δοκιμή για ένα σφάλμα που έχει ήδη διορθωθεί και δες τη να αποτυγχάνει στον παλιό κώδικα.', 'Write a test for a bug that is already fixed, and see it fail on the old code.'],
    ['Στο επόμενο κομμάτι κώδικα γράψε πρώτα τις δοκιμές.', 'For your next piece of code, write the tests first.']],
  d3: [['Κάθισε δίπλα σε κάποιον που ψάχνει ένα σφάλμα και γράψε κάθε υπόθεση που δοκίμασε.', 'Sit with someone who is hunting a bug and write every guess that they tried.'],
    ['Στο επόμενο σφάλμα γράψε στο ticket και την αιτία, όχι μόνο τη διόρθωση.', 'On the next bug, write the cause in the ticket too, not only the fix.']],
  d4: [['Πάρε μία προδιαγραφή και γράψε τρεις ερωτήσεις που αφήνει αναπάντητες.', 'Take one spec and write three questions that it leaves open.'],
    ['Γράψε μία σελίδα για την επόμενη λειτουργία: τι λύνει, τι δεν κάνει, πότε θεωρείται έτοιμη.', 'Write one page for the next feature: what it solves, what it does not do, when it counts as done.']],
  d5: [['Παρακολούθησε μία έκδοση από κοντά και γράψε τα βήματα, μαζί με το πώς γυρνάτε πίσω.', 'Follow one release closely and write its steps, including how you roll back.'],
    ['Κάνε εσύ την επόμενη έκδοση, με κάποιον έμπειρο σε αναμονή.', 'Do the next release yourself, with someone experienced on standby.']],
  d6: [['Εκτίμησε πέντε μικρές εργασίες πριν τις κάνεις και σημείωσε πόσο κράτησαν.', 'Estimate five small tasks before you do them, and note how long they took.'],
    ['Εκτίμησε την επόμενη λειτουργία σε κομμάτια και γράψε τι θα άλλαζε τον χρόνο.', 'Estimate the next feature in pieces and write what would change the time.']],
  d7: [['Βρες ποια προσωπικά δεδομένα κρατά μία εφαρμογή σας, πού, και ποιος τα βλέπει.', 'Find which personal data one of your apps keeps, where, and who can see it.'],
    ['Έλεγξε μία λειτουργία για δικαιώματα και δεδομένα που δεν χρειάζεται και πρότεινε μία αλλαγή.', 'Check one feature for rights and data that it does not need, and propose one change.']],
  d8: [['Παρουσίασε κάτι στην ομάδα για πέντε λεπτά και ρώτα τι δεν ήταν σαφές.', 'Present something to the team for five minutes and ask what was not clear.'],
    ['Κάνε εσύ ένα μέρος της επόμενης παρουσίασης σε πελάτη.', 'Give one part of the next client presentation yourself.']],
  d9: [['Φτιάξε ξανά μία αναφορά που υπάρχει ήδη και έλεγξε αν βγαίνουν τα ίδια νούμερα.', 'Rebuild a report that already exists and check that you get the same numbers.'],
    ['Φτιάξε μία αναφορά που απαντά σε μία ερώτηση της ομάδας και γράψε από πού βγαίνει κάθε νούμερο.', 'Make a report that answers one question of the team, and write where each number comes from.']],
  d10: [['Διάβασε δέκα κλειστά ticket και γράψε τις τρεις πιο συχνές απορίες.', 'Read ten closed tickets and write the three most common questions.'],
    ['Απάντησε σε πέντε ticket και μετά γράψε μία σύντομη οδηγία για την πιο συχνή απορία.', 'Answer five tickets, then write a short guide for the most common question.']],
  s1: [['Γράψε ένα πράγμα που σας καθυστερεί κάθε εβδομάδα και πες το στον υπεύθυνό σου μαζί με μία πρόταση.', 'Write one thing that slows you down every week, and tell your manager together with one proposal.'],
    ['Διάλεξε μία μικρή βελτίωση, κάνε τη και γράψε τι άλλαξε.', 'Pick one small improvement, make it, and write what changed.']],
  s2: [['Για δύο εβδομάδες γράφε τι υποσχέθηκες, σε ποιον και για πότε. Ό,τι δεν προλαβαίνεις, πες το πριν από την προθεσμία.', 'For two weeks, write what you promised, to whom and by when. If you will not make it, say so before the deadline.'],
    ['Πάρε μία υποχρέωση της ομάδας για έναν μήνα και ενημέρωνε πριν σε ρωτήσουν.', 'Take on one duty of the team for a month, and give updates before anyone asks.']],
  s3: [['Κάθε πρωί γράψε τα τρία πιο σημαντικά της ημέρας και στο τέλος τι έγινε. Κάν’ το για δύο εβδομάδες.', 'Every morning write the three most important things of the day, and at the end what got done. Do it for two weeks.'],
    ['Σχεδίασε μία εβδομάδα από πριν, με χώρο για απρόοπτα, και σύγκρινέ τη με αυτό που έγινε.', 'Plan one week ahead, with room for surprises, and compare it with what happened.']],
  s4: [['Στην επόμενη σύσκεψη πες σε ένα λεπτό τι έγινε, τι ακολουθεί και τι χρειάζεσαι.', 'At the next meeting, say in one minute what was done, what comes next and what you need.'],
    ['Κάνε εσύ την επόμενη ενημέρωση της ομάδας ή του πελάτη και στείλε μετά τα βασικά σε πέντε γραμμές.', 'Give the next briefing to the team or the customer, then send the main points in five lines.']],
  s5: [['Ζήτα από έναν συνάδελφο ένα πράγμα που θα άλλαζε στη δουλειά σου και γράψε το χωρίς να απαντήσεις αμέσως.', 'Ask a colleague for one thing they would change in your work, and write it down without answering at once.'],
    ['Πάρε το τελευταίο σχόλιο που σου έκαναν, κάνε την αλλαγή και δείξε τη σε όποιον το έγραψε.', 'Take the last comment you got, make the change and show it to whoever wrote it.']],
  s6: [['Στο επόμενο πρόβλημα γράψε δύο πιθανές λύσεις πριν ρωτήσεις ποια είναι η σωστή.', 'On the next problem, write two possible solutions before you ask which one is right.'],
    ['Λύσε ένα πρόβλημα που ξανάρχεται: βρες την αιτία του και γράψε τι άλλαξες.', 'Solve a problem that keeps coming back: find its cause and write what you changed.']],
};
const small = x => /^[^\p{Ll}]{2}/u.test(x) ? x : x[0].toLowerCase() + x.slice(1);        /* CMR stays CMR */
const FROM_GOOD = [([a, b]) => [`Κάν’ το μία φορά μαζί με κάποιον που το ξέρει καλά και γράψε τα βήματα. Στο τέλος να έχεις: ${small(a)}.`, `Do it once with someone who knows it well, and write down the steps. At the end you should have: ${small(b)}.`],
  ([a, b]) => [`Κάν’ το την επόμενη φορά μόνος ή μόνη σου και δείξε το πριν το παραδώσεις. Κράτα ως απόδειξη: ${small(a)}.`, `Next time do it on your own, and show it before you hand it over. Keep as proof: ${small(b)}.`]];
/* what to do this week for a skill: its own exercise first, or one made from its good proof, then the general ones. skill: { practice, good } */
export const tasksFor = (key, level, skill = {}) => { const n = Math.min(3, Math.max(1, level)), good = skill.good, own = skill.practice?.[n - 1] || PRACTICE[key]?.[n - 1] || (good?.[0] && good[1] && FROM_GOOD[n - 1]?.(good.map(x => x.replace(/\.$/, '')))); return own ? [own, ...TASKS[n]] : TASKS[n]; };

/* Real, free courses, checked on 26 and 27 December 2026. A skill with none says so. */
export const COURSES = [
  { s: ['p1', 'p2'], by: 'OpenLearn', name: ['Σχεδιασμός έργου: Gantt, κρίσιμη διαδρομή, κόστος', 'Planning a project: Gantt charts, critical path, costs'], info: ['8 ώρες, στα αγγλικά', '8 hours, in English'], url: 'https://www.open.edu/openlearn/money-business/business-strategy-studies/planning-project/content-section-0' },
  { s: ['p3', 'p4', 'p5', 'p7', 'p9', 'p10'], by: 'Procore Learning', name: ['Construction Bootcamp: σχέδια, συμβάσεις, ποιότητα, BIM', 'Construction Bootcamp: drawings, contracts, quality, BIM'], info: ['Μικρές ενότητες, στα αγγλικά', 'Short modules, in English'], url: 'https://learn.procore.com/' },
  { s: ['p3'], by: 'World Bank', name: ['Διαχείριση συμβάσεων στην πράξη', 'Contract management in practice'], info: ['Οδηγός PDF, στα αγγλικά', 'A PDF guide, in English'], url: 'https://thedocs.worldbank.org/en/doc/a5487590ccec42b5709816f40ae8b068-0290012024/original/Contract-Management-Practice-Procurement-Guidance-June-2024-FINAL.pdf' },
  { s: ['p6', 'p4'], by: 'ΕΛΙΝΥΑΕ', name: ['Οδηγός καλής πρακτικής για τα κατασκευαστικά έργα', 'Good practice guide for construction works'], info: ['Οδηγός PDF, στα ελληνικά', 'A PDF guide, in Greek'], url: 'https://www.elinyae.gr/sites/default/files/2019-07/kataskeyastika%20tel2_opt.1396860788031.pdf' },
  { s: ['p8'], by: 'OpenLearn', name: ['Διαχείριση κινδύνων', 'Risk management'], info: ['24 ώρες, στα αγγλικά', '24 hours, in English'], url: 'https://www.open.edu/openlearn/money-business/risk-management/content-section-overview' },
  { s: ['p1', 'p10'], by: 'PMI', name: ['Kickoff: τα βασικά της διαχείρισης έργου', 'Kickoff: the basics of project management'], info: ['45 λεπτά, στα αγγλικά', '45 minutes, in English'], url: 'https://www.pmi.org/kickoff' },
  { s: ['c1', 'c2', 'c4'], by: 'Schneider Electric University', name: ['Εγκαταστάσεις χαμηλής τάσης, υπολογισμός σε 8 βήματα', 'Low-voltage installations, the calculation in 8 steps'], info: ['Μικρά μαθήματα με δωρεάν λογαριασμό, στα αγγλικά', 'Short lessons with a free account, in English'], url: 'https://www.se.com/ww/en/about-us/university/' },
  { s: ['c5'], by: 'Danfoss Learning', name: ['Ψύξη και κλιματισμός, από τα βασικά', 'Refrigeration and air conditioning, from the basics'], info: ['Μικρά μαθήματα, έως 26 γλώσσες', 'Short lessons, up to 26 languages'], url: 'https://www.danfoss.com/en/service-and-support/learning/climate-solutions-learning/' },
  { s: ['c6'], by: 'Grundfos Ecademy', name: ['Αντλίες και πιεστικά για εγκαταστάτες', 'Pumps and pressure boosting for installers'], info: ['Μικρά μαθήματα, στα αγγλικά', 'Short lessons, in English'], url: 'https://www.grundfos.com/uk/learn/grundfos-for-installers' },
  { s: ['c8'], by: 'ΕΛΙΝΥΑΕ', name: ['Εργασία σε ύψος: οδηγός και συχνές ερωτήσεις', 'Work at height: guide and common questions'], info: ['Οδηγός, στα ελληνικά', 'A guide, in Greek'], url: 'https://www.elinyae.gr/themata-yae/ergasia-se-ypsos' },
  { s: ['d1'], by: 'GitHub Skills', name: ['Έλεγχος pull request βήμα βήμα', 'Reviewing pull requests, step by step'], info: ['Πρακτική άσκηση, στα αγγλικά', 'Hands-on exercise, in English'], url: 'https://github.com/skills/review-pull-requests' },
  { s: ['d2'], by: 'Test Automation University', name: ['Γερές βάσεις στις αυτόματες δοκιμές', 'Setting a foundation for test automation'], info: ['Βίντεο και κουίζ, στα αγγλικά', 'Videos and quizzes, in English'], url: 'https://testautomationu.applitools.com/' },
  { s: ['d4'], by: 'Google', name: ['Τεχνική γραφή, πρώτο μέρος', 'Technical Writing One'], info: ['Στα αγγλικά', 'In English'], url: 'https://developers.google.com/tech-writing' },
  { s: ['d7'], by: 'Cisco Networking Academy', name: ['Εισαγωγή στην κυβερνοασφάλεια', 'Introduction to Cybersecurity'], info: ['6 ώρες, και στα ελληνικά', '6 hours, also in Greek'], url: 'https://www.netacad.com/courses/introduction-to-cybersecurity?courseLang=en-US' },
  { s: ['s4', 's5', 'd8', 'g8', 'k5', 'e5', 'a8'], by: 'OpenLearn', name: ['Επικοινωνία στη δουλειά', 'Effective communication in the workplace'], info: ['24 ώρες, στα αγγλικά', '24 hours, in English'], url: 'https://www.open.edu/openlearn/money-business/effective-communication-the-workplace' },
  { s: ['s1', 's2', 's3', 's6', 'c10'], by: 'OpenLearn', name: ['Δεξιότητες για τη δουλειά: οργάνωση, ηγεσία, έργα', 'Work skills: organisation, leadership, projects'], info: ['Πολλά μικρά μαθήματα, στα αγγλικά', 'Many short courses, in English'], url: 'https://www.open.edu/openlearn/work-skills' },
];

/* Circular 28024 of 3 April 2026. Salaried staff are exempt (PD 108/2013, art. 15 par. 2), but not for mechanical installations (PD 115/2012). */
export const LICENCE = {
  text: ['Άδειες τεχνικών του 2014 θέλουν θεώρηση έως 30 Ιουνίου 2027. Όσοι δουλεύουν μόνο ως μισθωτοί εξαιρούνται, εκτός αν έχουν άδεια μηχανολογικών εγκαταστάσεων.', 'Technicians’ licences from 2014 must be renewed by 30 June 2027. People who work only as employees are exempt, unless they hold a mechanical installations licence.'],
  link: ['Η ανακοίνωση', 'The announcement (in Greek)'],
  url: 'https://syrospress.gr/anakoinosi-schetika-me-theorisi-epangelmatikon-adeion/',
};

/* Licences that are renewed by law rather than expire */
export const RENEWED = /^[ΆΑ]δεια|licen[cs]e/i;
