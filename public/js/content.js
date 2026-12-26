/* Everything LiveSkill says about skills, in Greek and English: ['ελληνικά', 'English'].
   A new company starts from the list of its type and can change it afterwards.
   Both the website (browser) and the server read this file. */

export const LEVELS = [['Όχι ακόμα', 'Not yet'], ['Με βοήθεια', 'With help'], ['Χωρίς βοήθεια', 'Works alone'], ['Το διδάσκει', 'Can teach it', 'Το διδάσκεις']];

/* The six skills that both company types share */
export const SHARED = [
  { id: 's1', name: ['Πρωτοβουλία', 'Initiative'], good: ['Πρότεινες μια βελτίωση και την έκανες', 'You suggested an improvement and made it'] },
  { id: 's2', name: ['Επαγγελματισμός', 'Professionalism'], good: ['Κράτησες ό,τι συμφώνησες για έναν μήνα', 'You kept every agreement for a month'] },
  { id: 's3', name: ['Οργάνωση', 'Organisation'], good: ['Ετοίμασες υλικά και πρόγραμμα από πριν', 'You prepared materials and schedule ahead'] },
  { id: 's4', name: ['Επικοινωνία', 'Communication'], good: ['Έκανες την ενημέρωση της ομάδας ή του πελάτη', 'You ran the team or customer briefing'] },
  { id: 's5', name: ['Αποδοχή σχολίων', 'Taking feedback'], good: ['Άλλαξες κάτι μετά από σχόλιο συναδέλφου', 'You changed something after a colleague’s comment'] },
  { id: 's6', name: ['Επίλυση προβλημάτων', 'Problem solving'], good: ['Βρήκες λύση χωρίς να σταματήσει η δουλειά', 'You found a fix without stopping the job'] },
];

const POWER_OFF = ['Πάντα με κομμένο ρεύμα και με αδειούχο ηλεκτρολόγο παρόντα.', 'Always with the power off and a licensed electrician present.'];

export const TYPES = {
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
};

/* The coach's weekly task, by the level the person is working towards */
export const TASKS = {
  1: [['Παρακολούθησε έναν συνάδελφο σε μία τέτοια δουλειά και γράψε τρία βήματα που είδες.', 'Watch a colleague do one such job and write down three steps you saw.'],
      ['Κάνε ένα μικρό κομμάτι της δουλειάς με έναν έμπειρο συνάδελφο δίπλα σου.', 'Do a small part of the job with an experienced colleague beside you.']],
  2: [['Κάνε μία τέτοια δουλειά από την αρχή ως το τέλος και ζήτα έναν έλεγχο πριν την παραδώσεις.', 'Do one such job from start to finish and ask for a check before you hand it over.'],
      ['Πριν ξεκινήσεις, γράψε τα βήματα που θα ακολουθήσεις. Στο τέλος σημείωσε τι άλλαξε.', 'Before you start, write the steps you will follow. At the end, note what changed.']],
  3: [['Δείξε σε έναν συνάδελφο πώς γίνεται και άφησέ τον να το κάνει με εσένα δίπλα του.', 'Show a colleague how it is done, then let them do it with you beside them.'],
      ['Γράψε μισή σελίδα: τα τρία λάθη που βλέπεις πιο συχνά και πώς τα αποφεύγεις.', 'Write half a page: the three mistakes you see most and how to avoid them.']],
};

/* Real, free courses, checked on 26 December 2026. A skill with none says so. */
export const COURSES = [
  { s: ['c1', 'c2', 'c4'], by: 'Schneider Electric University', name: ['Εγκαταστάσεις χαμηλής τάσης, υπολογισμός σε 8 βήματα', 'Low-voltage installations, the calculation in 8 steps'], info: ['Μικρά μαθήματα με δωρεάν λογαριασμό, στα αγγλικά', 'Short lessons with a free account, in English'], url: 'https://www.se.com/ww/en/about-us/university/' },
  { s: ['c5'], by: 'Danfoss Learning', name: ['Ψύξη και κλιματισμός, από τα βασικά', 'Refrigeration and air conditioning, from the basics'], info: ['Μικρά μαθήματα, έως 26 γλώσσες', 'Short lessons, up to 26 languages'], url: 'https://www.danfoss.com/en/service-and-support/learning/climate-solutions-learning/' },
  { s: ['c6'], by: 'Grundfos Ecademy', name: ['Αντλίες και πιεστικά για εγκαταστάτες', 'Pumps and pressure boosting for installers'], info: ['Μικρά μαθήματα, στα αγγλικά', 'Short lessons, in English'], url: 'https://www.grundfos.com/uk/learn/grundfos-for-installers' },
  { s: ['c8'], by: 'ΕΛΙΝΥΑΕ', name: ['Εργασία σε ύψος: οδηγός και συχνές ερωτήσεις', 'Work at height: guide and common questions'], info: ['Οδηγός, στα ελληνικά', 'A guide, in Greek'], url: 'https://www.elinyae.gr/themata-yae/ergasia-se-ypsos' },
  { s: ['d1'], by: 'GitHub Skills', name: ['Έλεγχος pull request βήμα βήμα', 'Reviewing pull requests, step by step'], info: ['Πρακτική άσκηση, στα αγγλικά', 'Hands-on exercise, in English'], url: 'https://github.com/skills/review-pull-requests' },
  { s: ['d2'], by: 'Test Automation University', name: ['Γερές βάσεις στις αυτόματες δοκιμές', 'Setting a foundation for test automation'], info: ['Βίντεο και κουίζ, στα αγγλικά', 'Videos and quizzes, in English'], url: 'https://testautomationu.applitools.com/' },
  { s: ['d4'], by: 'Google', name: ['Τεχνική γραφή, πρώτο μέρος', 'Technical Writing One'], info: ['Στα αγγλικά', 'In English'], url: 'https://developers.google.com/tech-writing' },
  { s: ['d7'], by: 'Cisco Networking Academy', name: ['Εισαγωγή στην κυβερνοασφάλεια', 'Introduction to Cybersecurity'], info: ['6 ώρες, και στα ελληνικά', '6 hours, also in Greek'], url: 'https://www.netacad.com/courses/introduction-to-cybersecurity?courseLang=en-US' },
  { s: ['s4', 's5', 'd8'], by: 'OpenLearn', name: ['Επικοινωνία στη δουλειά', 'Effective communication in the workplace'], info: ['24 ώρες, στα αγγλικά', '24 hours, in English'], url: 'https://www.open.edu/openlearn/money-business/effective-communication-the-workplace' },
  { s: ['s1', 's2', 's3', 's6', 'c10'], by: 'OpenLearn', name: ['Δεξιότητες για τη δουλειά: οργάνωση, ηγεσία, έργα', 'Work skills: organisation, leadership, projects'], info: ['Πολλά μικρά μαθήματα, στα αγγλικά', 'Many short courses, in English'], url: 'https://www.open.edu/openlearn/work-skills' },
];

/* Circular 28024 of 3 April 2026. Salaried staff are exempt (PD 108/2013, art. 15 par. 2), but not for mechanical installations (PD 115/2012). */
export const LICENCE = {
  text: ['Άδειες τεχνικών του 2014 θέλουν θεώρηση έως 30 Ιουνίου 2027. Όσοι δουλεύουν μόνο ως μισθωτοί εξαιρούνται, εκτός αν έχουν άδεια μηχανολογικών εγκαταστάσεων.', 'Technicians’ licences from 2014 must be renewed by 30 June 2027. People who work only as employees are exempt, unless they hold a mechanical installations licence.'],
  link: ['Η ανακοίνωση', 'The announcement (in Greek)'],
  url: 'https://syrospress.gr/anakoinosi-schetika-me-theorisi-epangelmatikon-adeion/',
};

/* Licences that are renewed by law rather than expire */
export const RENEWED = /^(Άδεια|.*licen[cs]e)/i;
