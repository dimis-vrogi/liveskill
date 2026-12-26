/* The invented team of ten that visitors can try. Days count from today: -26 is 26 days ago. */
export const SAMPLE = {
  con: {
    proofs: [
      { d: -26, who: 'nikos', s: 'c2', k: 'photo', n: 2, by: 'giorgos', ok: 1, ref: ['Έργο Α, φωτ. 12', 'Site A, photo 12'], note: ['Πίνακας ορόφου με 18 γραμμές.', 'Floor panel with 18 circuits.'], fb: ['Καθαρή σήμανση. Θέλει πιο σφιχτά δεσίματα.', 'Clear labels. The ties need to be tighter.'] },
      { d: -25, who: 'katerina', s: 'c1', k: 'photo', n: 1, by: 'eleni', ok: 1, ref: ['Έργο Α, φωτ. 15', 'Site A, photo 15'], note: ['Όδευση σε δύο δωμάτια.', 'Cable run in two rooms.'], fb: ['Σωστή όδευση. Μέτρα δύο φορές πριν κόψεις.', 'Good run. Measure twice before you cut.'] },
      { d: -19, who: 'sofia', s: 'c4', k: 'form', n: 1, by: 'maria', ok: 1, ref: ['Έντυπο μετρήσεων 7', 'Test form 7'], note: ['Μέτρηση γείωσης και μόνωσης.', 'Earthing and insulation readings.'], fb: ['Σωστές τιμές. Γράψε και ποιο όργανο χρησιμοποίησες.', 'Correct values. Write down which instrument you used.'] },
      { d: -17, who: 'eleni', s: 'c3', k: 'form', n: 2, by: 'giorgos', ok: 1, ref: ['Δελτίο 104', 'Job sheet 104'], note: ['Έπεφτε το ρελέ διαρροής στην κουζίνα.', 'The residual-current breaker in the kitchen kept tripping.'], fb: ['Βρήκες την αιτία μόνη σου σε μία ώρα.', 'You found the cause on your own in an hour.'] },
      { d: -13, who: 'petros', s: 's3', k: 'seen', n: 2, by: 'eleni', ok: 1, ref: ['Αποθήκη', 'Storeroom'], note: ['Υλικά και εργαλεία έτοιμα για το Έργο Β.', 'Materials and tools ready for Site B.'], fb: ['Όλα έτοιμα από την προηγούμενη.', 'Everything ready the day before.'] },
      { d: -11, who: 'nikos', s: 'c7', k: 'photo', n: 2, by: 'maria', ok: 1, ref: ['Σχέδιο Η-03', 'Drawing E-03'], note: ['Σημείωσα δύο αλλαγές στο σχέδιο φωτισμού.', 'I marked two changes on the lighting drawing.'], fb: ['Σημείωσες σωστά τις αλλαγές.', 'You marked the changes correctly.'] },
      { d: -9, who: 'kostas', s: 'c3', k: 'form', n: 2, by: 'nikos', ok: 1, ref: ['Δελτίο 109', 'Job sheet 109'], note: ['Η μονάδα δεν ξεκινούσε. Χαλασμένος πυκνωτής.', 'The unit would not start. Faulty capacitor.'], fb: ['Σωστή διάγνωση. Την επόμενη φορά ενημέρωσε νωρίτερα.', 'Right diagnosis. Next time, tell us sooner.'] },
      { d: -6, who: 'anna', s: 'c6', k: 'photo', n: 2, by: 'petros', ref: ['Έργο Β, φωτ. 3', 'Site B, photo 3'], note: ['Άλλαξα τη βάνα στο λουτρό του 2ου ορόφου.', 'I replaced the valve in the 2nd-floor bathroom.'] },
      { d: -5, who: 'katerina', s: 'c6', k: 'seen', n: 1, by: 'petros', ok: 1, ref: ['Έργο Β', 'Site B'], note: ['Σύνδεση νιπτήρα, με τον Πέτρο δίπλα μου.', 'Basin connection, with Petros beside me.'], fb: ['Καλή αρχή. Έλεγξε και τη στεγανότητα.', 'Good start. Check for leaks too.'] },
      { d: -3, who: 'sofia', s: 'c2', k: 'photo', n: 2, by: null, ref: ['Έργο Β, φωτ. 8', 'Site B, photo 8'], note: ['Δεύτερος πίνακας ορόφου, μόνη μου.', 'Second floor panel, on my own.'] },
      { d: -2, who: 'nikos', s: 'c2', k: 'photo', n: 3, by: 'giorgos', ref: ['Έργο Β, φωτ. 9', 'Site B, photo 9'], note: ['Έδειξα στον Μάνο έναν πίνακα από την αρχή.', 'I showed Manos a panel from start to finish.'] },
      { d: -1, who: 'maria', s: 's5', k: 'msg', n: 3, by: 'anna', ok: 1, ref: ['Ομάδα έργου', 'Site team chat'], note: ['Άλλαξα τη σειρά εργασιών μετά από σχόλιο του συνεργείου.', 'I changed the work order after a comment from the crew.'], fb: ['Άκουσες και άλλαξες το πρόγραμμα την ίδια μέρα.', 'You listened and changed the schedule the same day.'] },
    ],
    goals: [
      { who: 'nikos', s: 'c2', to: 3, d: 60, how: ['Δείχνω σε έναν βοηθό έναν πίνακα από την αρχή', 'Show an assistant a panel from start to finish'] },
      { who: 'anna', s: 'c6', to: 2, d: 20, how: ['Δύο δουλειές μαζί με τον Πέτρο', 'Two jobs together with Petros'] },
      { who: 'eleni', s: 'c3', to: 2, d: -5, how: ['Δύο βλάβες μόνη μου, με έλεγχο στο τέλος', 'Two faults on my own, checked at the end'] },
      { who: 'katerina', s: 'c9', to: 1, d: -3, how: ['Σεμινάριο χειριστή', 'Operator seminar'] },
      { who: 'manos', s: 's3', to: 2, d: 45, how: ['Ετοιμάζω τα υλικά κάθε Παρασκευή', 'Prepare the materials every Friday'] },
      { who: 'sofia', s: 'c5', to: 1, d: 90, how: ['Δύο επισκέψεις μαζί με τον Κώστα', 'Two visits together with Kostas'] },
    ],
    held: [
      { who: 'giorgos', c: 0, from: '2014-05-12', to: null }, { who: 'nikos', c: 3, from: -1070, to: 25 },
      { who: 'eleni', c: 0, from: '2019-03-04', to: null }, { who: 'kostas', c: 2, from: -2551, to: 5 },
      { who: 'petros', c: 4, from: -760, to: -30 }, { who: 'giorgos', c: 4, from: -678, to: 52 },
      { who: 'maria', c: 5, from: -295, to: 800 }, { who: 'nikos', c: 4, from: -200, to: 530 }, { who: 'anna', c: 6, from: '2014-09-18', to: '2027-06-30', renew: 1 },
    ],
  },
  soft: {
    proofs: [
      { d: -26, who: 'nikos', s: 'd2', k: 'pr', n: 2, by: 'giorgos', ok: 1, ref: 'PR 214', note: ['Δοκιμές για το καλάθι αγορών.', 'Tests for the shopping cart.'], fb: ['Καλή κάλυψη. Λείπει μία οριακή περίπτωση.', 'Good coverage. One edge case is missing.'] },
      { d: -25, who: 'katerina', s: 'd1', k: 'pr', n: 1, by: 'eleni', ok: 1, ref: 'PR 217', note: ['Σχόλια σε αλλαγή της σελίδας σύνδεσης.', 'Comments on a change to the sign-in page.'], fb: ['Χρήσιμα σχόλια. Εξήγησε και το γιατί.', 'Useful comments. Explain the why too.'] },
      { d: -19, who: 'sofia', s: 'd4', k: 'ticket', n: 1, by: 'maria', ok: 1, ref: 'Ticket 388', note: ['Προδιαγραφή για τη φόρμα επικοινωνίας.', 'Spec for the contact form.'], fb: ['Σωστή δομή. Πρόσθεσε παραδείγματα.', 'Right structure. Add examples.'] },
      { d: -17, who: 'eleni', s: 'd3', k: 'ticket', n: 2, by: 'giorgos', ok: 1, ref: 'Ticket 391', note: ['Αργούσε η αναζήτηση προϊόντων.', 'Product search was slow.'], fb: ['Βρήκες την αιτία μόνη σου σε μία ώρα.', 'You found the cause on your own in an hour.'] },
      { d: -13, who: 'petros', s: 's3', k: 'doc', n: 2, by: 'eleni', ok: 1, ref: ['Πλάνο εβδομάδας', 'Weekly plan'], note: ['Πλάνο εβδομάδας για τρία άτομα.', 'Weekly plan for three people.'], fb: ['Το πλάνο ήταν έτοιμο από την Παρασκευή.', 'The plan was ready by Friday.'] },
      { d: -11, who: 'nikos', s: 'd7', k: 'pr', n: 2, by: 'maria', ok: 1, ref: 'PR 226', note: ['Έλεγχος δικαιωμάτων στις αναφορές.', 'Permission checks on the reports.'], fb: ['Έκλεισες σωστά το κενό πρόσβασης.', 'You closed the access gap correctly.'] },
      { d: -9, who: 'kostas', s: 'd3', k: 'ticket', n: 2, by: 'nikos', ok: 1, ref: 'Ticket 402', note: ['Έπεφτε ο διακομιστής κάθε βράδυ.', 'The server went down every night.'], fb: ['Σωστή διάγνωση. Την επόμενη φορά ενημέρωσε νωρίτερα.', 'Right diagnosis. Next time, tell us sooner.'] },
      { d: -6, who: 'anna', s: 'd6', k: 'ticket', n: 2, by: 'petros', ref: 'Ticket 410', note: ['Εκτίμηση 3 ημέρες, χρειάστηκαν 3,5.', 'Estimated 3 days, it took 3.5.'] },
      { d: -5, who: 'katerina', s: 'd6', k: 'ticket', n: 1, by: 'petros', ok: 1, ref: 'Ticket 411', note: ['Πρώτη εκτίμηση, με τον Πέτρο δίπλα μου.', 'First estimate, with Petros beside me.'], fb: ['Καλή αρχή. Άφησε και λίγο περιθώριο.', 'Good start. Leave a little margin.'] },
      { d: -3, who: 'sofia', s: 'd2', k: 'pr', n: 2, by: null, ref: 'PR 233', note: ['Δοκιμές για τη φόρμα παραγγελίας, μόνη μου.', 'Tests for the order form, on my own.'] },
      { d: -2, who: 'nikos', s: 'd2', k: 'pr', n: 3, by: 'giorgos', ref: 'PR 235', note: ['Έγραψα οδηγό δοκιμών και τον δοκίμασε ο Μάνος.', 'I wrote a testing guide and Manos tried it.'] },
      { d: -1, who: 'maria', s: 's5', k: 'chat', n: 3, by: 'anna', ok: 1, ref: ['Μήνυμα στο #ομάδα', 'Message in #team'], note: ['Άλλαξα το πρόγραμμα μετά από σχόλιο της ομάδας.', 'I changed the schedule after a comment from the team.'], fb: ['Άκουσες και άλλαξες το πρόγραμμα την ίδια μέρα.', 'You listened and changed the schedule the same day.'] },
    ],
    goals: [
      { who: 'nikos', s: 'd2', to: 3, d: 60, how: ['Γράφω οδηγό δοκιμών για την ομάδα', 'Write a testing guide for the team'] },
      { who: 'anna', s: 'd6', to: 2, d: 20, how: ['Δύο εκτιμήσεις μαζί με τον Πέτρο', 'Two estimates together with Petros'] },
      { who: 'eleni', s: 'd3', to: 2, d: -5, how: ['Δύο σφάλματα μόνη μου, με έλεγχο στο τέλος', 'Two bugs on my own, checked at the end'] },
      { who: 'katerina', s: 'd9', to: 1, d: -3, how: ['Δωρεάν μάθημα ανάλυσης στοιχείων', 'Free data analysis course'] },
      { who: 'manos', s: 's3', to: 2, d: 45, how: ['Ετοιμάζω το πλάνο κάθε Παρασκευή', 'Prepare the plan every Friday'] },
      { who: 'sofia', s: 'd5', to: 1, d: 90, how: ['Παρακολουθώ δύο εκδόσεις', 'Sit in on two releases'] },
    ],
    held: [
      { who: 'giorgos', c: 0, from: -695, to: 400 }, { who: 'nikos', c: 3, from: -1070, to: 25 }, { who: 'eleni', c: 0, from: -195, to: 900 },
      { who: 'kostas', c: 2, from: -1090, to: 5 }, { who: 'petros', c: 4, from: -760, to: -30 }, { who: 'giorgos', c: 4, from: -678, to: 52 },
      { who: 'maria', c: 5, from: -295, to: 800 }, { who: 'nikos', c: 4, from: -200, to: 530 }, { who: 'anna', c: 6, from: -400, to: 695 },
    ],
  },
};

/* Greek needs the name in several forms: nom ο Νίκος, acc τον Νίκο, voc Νίκο. lv: starting levels, ten technical then six shared; null means the skill is not part of the job. */
const N = null;
export const PEOPLE = [
  { id: 'giorgos', n: ['Γιώργος Α.', 'Giorgos A.'], nom: ['ο Γιώργος', 'Giorgos'], acc: ['τον Γιώργο', 'Giorgos'], voc: ['Γιώργο', 'Giorgos'], con: ['Εργοδηγός', 'Foreman'], soft: ['Επικεφαλής ομάδας', 'Team lead'], lv: [3, 3, 3, 2, N, N, 3, 2, N, 3, 2, 3, 2, 3, 1, 3] },
  { id: 'maria', n: ['Μαρία Β.', 'Maria V.'], nom: ['η Μαρία', 'Maria'], acc: ['τη Μαρία', 'Maria'], voc: ['Μαρία', 'Maria'], con: ['Μηχανικός έργου', 'Project engineer'], soft: ['Υπεύθυνη προϊόντος', 'Product manager'], lv: [N, N, N, 2, N, N, 3, N, N, 2, 3, 3, 3, 3, 2, 2] },
  { id: 'nikos', n: ['Νίκος Γ.', 'Nikos G.'], nom: ['ο Νίκος', 'Nikos'], acc: ['τον Νίκο', 'Nikos'], voc: ['Νίκο', 'Nikos'], con: ['Ηλεκτρολόγος', 'Electrician'], soft: ['Προγραμματιστής', 'Developer'], lv: [2, 1, 2, N, N, N, 1, 2, N, N, 1, 2, 1, 1, 2, 2] },
  { id: 'eleni', n: ['Ελένη Δ.', 'Eleni D.'], nom: ['η Ελένη', 'Eleni'], acc: ['την Ελένη', 'Eleni'], voc: ['Ελένη', 'Eleni'], con: ['Ηλεκτρολόγος', 'Electrician'], soft: ['Προγραμματίστρια', 'Developer'], lv: [2, 2, 1, 1, N, N, 2, N, N, N, 2, 2, 3, 2, 2, 2] },
  { id: 'kostas', n: ['Κώστας Ε.', 'Kostas E.'], nom: ['ο Κώστας', 'Kostas'], acc: ['τον Κώστα', 'Kostas'], voc: ['Κώστα', 'Kostas'], con: ['Ψυκτικός', 'Refrigeration technician'], soft: ['Μηχανικός υποδομών', 'Infrastructure engineer'], lv: [N, N, 1, N, 3, N, N, 1, N, N, 1, 2, 2, 1, 1, 2] },
  { id: 'anna', n: ['Άννα Ζ.', 'Anna Z.'], nom: ['η Άννα', 'Anna'], acc: ['την Άννα', 'Anna'], voc: ['Άννα', 'Anna'], con: ['Τεχνικός συντήρησης', 'Maintenance technician'], soft: ['Έλεγχος ποιότητας', 'Quality assurance'], lv: [N, N, 1, N, 1, 1, N, N, N, 1, 2, 2, 2, 3, 3, 1] },
  { id: 'petros', n: ['Πέτρος Η.', 'Petros I.'], nom: ['ο Πέτρος', 'Petros'], acc: ['τον Πέτρο', 'Petros'], voc: ['Πέτρο', 'Petros'], con: ['Υδραυλικός', 'Plumber'], soft: ['Υποστήριξη πελατών', 'Customer support'], lv: [N, N, N, N, 0, 3, N, 2, N, N, 1, 1, 1, 2, 1, 2] },
  { id: 'sofia', n: ['Σοφία Θ.', 'Sofia T.'], nom: ['η Σοφία', 'Sofia'], acc: ['τη Σοφία', 'Sofia'], voc: ['Σοφία', 'Sofia'], con: ['Ηλεκτρολόγος', 'Electrician'], soft: ['Αναλύτρια', 'Analyst'], lv: [2, N, N, 0, N, N, 1, N, N, N, 2, 2, 1, 2, 2, 1] },
  { id: 'manos', n: ['Μάνος Ι.', 'Manos I.'], nom: ['ο Μάνος', 'Manos'], acc: ['τον Μάνο', 'Manos'], voc: ['Μάνο', 'Manos'], con: ['Βοηθός', 'Assistant'], soft: ['Ασκούμενος', 'Intern'], lv: [1, 0, N, N, N, N, N, 0, N, N, 1, 1, 0, 1, 2, 0] },
  { id: 'katerina', n: ['Κατερίνα Κ.', 'Katerina K.'], nom: ['η Κατερίνα', 'Katerina'], acc: ['την Κατερίνα', 'Katerina'], voc: ['Κατερίνα', 'Katerina'], con: ['Βοηθός', 'Assistant'], soft: ['Ασκούμενη', 'Intern'], lv: [0, N, N, N, N, 0, N, N, 0, N, 2, 1, 1, 1, 2, 1] },
];
