/* The invented teams of ten that visitors can try. The first one is a construction project management team, with an office building (Project A) and a hotel (Project B).
   Days count from today: -26 is 26 days ago. plan: steps somebody already accepted, their own (me) or the company's (co). */
export const SAMPLE = {
  pm: {
    company: ['Παράδειγμα Έργων Α.Ε.', 'Example Projects Ltd'], teamGoal: 'p6',
    proofs: [
      { d: -26, who: 'nikos', s: 'p4', k: 'photo', n: 2, by: 'giorgos', ok: 1, ref: ['Έργο Α, φωτ. 12', 'Project A, photo 12'], note: ['Έλεγχος ξυλοτύπων και οπλισμού στον 2ο όροφο.', 'Formwork and rebar check on the 2nd floor.'], fb: ['Σωστός έλεγχος. Γράψε και ποιος ήταν παρών.', 'Right checks. Write down who was there too.'] },
      { d: -25, who: 'manos', s: 'p4', k: 'doc', n: 1, by: 'nikos', ok: 1, ref: ['Ημερήσια αναφορά 41', 'Daily report 41'], note: ['Πρώτη ημερήσια αναφορά, με τον Νίκο δίπλα μου.', 'My first daily report, with Nikos beside me.'], fb: ['Καλή αρχή. Βάλε και τον καιρό, επηρεάζει τις εργασίες.', 'Good start. Add the weather, it affects the work.'] },
      { d: -19, who: 'sofia', s: 'p7', k: 'doc', n: 2, by: 'kostas', ok: 1, ref: ['Σχέδιο Α-204', 'Drawing A-204'], note: ['Σχόλια σε έξι σχέδια ψευδοροφών.', 'Comments on six ceiling drawings.'], fb: ['Βρήκες τη σύγκρουση με τους αεραγωγούς πριν φτάσει στο εργοτάξιο.', 'You found the clash with the ducts before it reached the site.'] },
      { d: -17, who: 'eleni', s: 'p3', k: 'doc', n: 1, by: 'giorgos', ok: 1, ref: ['Επιστολή 27', 'Letter 27'], note: ['Επιστολή για καθυστέρηση, με αναφορά στον όρο.', 'A delay letter that cites the clause.'], fb: ['Σωστός όρος. Γράψε και πότε άρχισε η καθυστέρηση.', 'Right clause. Say when the delay began too.'] },
      { d: -13, who: 'petros', s: 's3', k: 'doc', n: 2, by: 'eleni', ok: 1, ref: ['Πλάνο ελέγχων', 'Inspection plan'], note: ['Έλεγχοι ασφάλειας για τον επόμενο μήνα, και στα δύο έργα.', 'Next month’s safety checks, for both projects.'], fb: ['Ήταν έτοιμο μία εβδομάδα πριν.', 'It was ready a week ahead.'] },
      { d: -11, who: 'nikos', s: 'p5', k: 'form', n: 2, by: 'anna', ok: 1, ref: ['Έντυπο επιθεώρησης 31', 'Inspection form 31'], note: ['Σκυροδέτηση πλάκας: έλεγχος πριν και μετά.', 'Slab pour: checks before and after.'], fb: ['Πλήρες έντυπο. Πρόσθεσε και τα δελτία του σκυροδέματος.', 'Complete form. Attach the concrete delivery notes too.'] },
      { d: -9, who: 'kostas', s: 'p10', k: 'form', n: 2, by: 'giorgos', ok: 1, ref: ['Πρωτόκολλο δοκιμής 4', 'Test record 4'], note: ['Δοκιμή αντλιών πυρόσβεσης με τον ανάδοχο.', 'Fire pump test with the contractor.'], fb: ['Πλήρης δοκιμή. Την επόμενη φορά ενημέρωσε νωρίτερα τον πελάτη.', 'Complete test. Next time, tell the client sooner.'] },
      { d: -6, who: 'anna', s: 'p6', k: 'form', n: 2, by: 'petros', ref: ['Έλεγχος ασφάλειας 18', 'Safety check 18'], note: ['Έλεγχος σκαλωσιάς με τη λίστα, τρεις παρατηρήσεις.', 'Scaffold check with the list, three remarks.'] },
      { d: -5, who: 'katerina', s: 'p1', k: 'doc', n: 1, by: 'maria', ok: 1, ref: ['Πρόγραμμα, έκδοση 6', 'Schedule, revision 6'], note: ['Πέρασα την πρόοδο της εβδομάδας, με τη Μαρία δίπλα μου.', 'I entered the week’s progress, with Maria beside me.'], fb: ['Καλή αρχή. Κοίτα και τις εξαρτήσεις.', 'Good start. Check the dependencies too.'] },
      { d: -3, who: 'sofia', s: 'p4', k: 'photo', n: 2, by: null, ref: ['Έργο Β, φωτ. 8', 'Project B, photo 8'], note: ['Επιθεώρηση όψης στο εργοτάξιο, μόνη μου.', 'Façade inspection on site, on my own.'] },
      { d: -2, who: 'nikos', s: 'p4', k: 'photo', n: 3, by: 'giorgos', ref: ['Έργο Β, φωτ. 9', 'Project B, photo 9'], note: ['Έδειξα στον Μάνο τον έλεγχο πριν από τη σκυροδέτηση, από την αρχή.', 'I showed Manos the checks before a pour, from start to finish.'] },
      { d: -1, who: 'maria', s: 's5', k: 'msg', n: 3, by: 'anna', ok: 1, ref: ['Ομάδα έργου', 'Project team chat'], note: ['Άλλαξα το πρόγραμμα μετά από σχόλιο του εργοταξίου.', 'I changed the schedule after a comment from the site.'], fb: ['Άκουσες και άλλαξες το πρόγραμμα την ίδια μέρα.', 'You listened and changed the schedule the same day.'] },
    ],
    goals: [
      { who: 'nikos', s: 'p4', to: 3, d: 60, how: ['Δείχνω σε έναν ασκούμενο έναν έλεγχο από την αρχή', 'Show a trainee an inspection from start to finish'] },
      { who: 'anna', s: 'p6', to: 2, d: 20, how: ['Δύο έλεγχοι μαζί με τον Πέτρο', 'Two checks together with Petros'] },
      { who: 'sofia', s: 'p7', to: 2, d: -5, how: ['Έλεγχος έξι σχεδίων μαζί με τον Κώστα', 'Review six drawings together with Kostas'] },
      { who: 'katerina', s: 'p1', to: 2, d: -3, how: ['Δύο ενημερώσεις του προγράμματος μόνη μου', 'Two schedule updates on my own'] },
      { who: 'manos', s: 's3', to: 2, d: 45, how: ['Ετοιμάζω τον φάκελο του έργου κάθε Παρασκευή', 'Prepare the project file every Friday'] },
      { who: 'eleni', s: 'p3', to: 2, d: 75, how: ['Τρεις επιστολές, με έλεγχο από τον Γιώργο', 'Three letters, checked by Giorgos'] },
    ],
    held: [
      { who: 'giorgos', c: 0, from: '2009-11-16', to: null }, { who: 'nikos', c: 3, from: -1070, to: 25 }, { who: 'kostas', c: 0, from: '2016-09-12', to: null },
      { who: 'petros', c: 2, from: -1820, to: 5 }, { who: 'petros', c: 4, from: -760, to: -30 }, { who: 'giorgos', c: 1, from: -1043, to: 52 },
      { who: 'anna', c: 5, from: -295, to: 800 }, { who: 'nikos', c: 4, from: -200, to: 530 }, { who: 'maria', c: 6, from: -400, to: 695 },
    ],
    plan: {
      me: [{ d: -4, done: 1, s: 'p4', text: ['Κάνε έναν πλήρη έλεγχο μαζί με τον Μάνο', 'Do a full inspection together with Manos'] }, { d: 5, s: 'p4', text: ['Γράψε σε μισή σελίδα τα τρία λάθη που βλέπεις πιο συχνά στον οπλισμό', 'Write half a page on the three rebar mistakes you see most'] }, { d: 18, s: 'p6', text: ['Κάνε έναν έλεγχο ασφάλειας μαζί με τον Πέτρο', 'Do one safety check together with Petros'] }],
      co: [{ d: -6, done: 1, s: 'p6', text: ['Ομαδικός στόχος για την ασφάλεια εργοταξίου', 'Set a team goal for site safety'] }, { d: 6, s: null, text: ['Κλείσιμο σεμιναρίου πρώτων βοηθειών', 'Book the first aid course'] }, { d: 15, s: 'p2', text: ['Στην επόμενη αναφορά κόστους να συμμετέχει και δεύτερο άτομο', 'Have a second person join the next cost report'] }],
    },
  },
  con: {
    teamGoal: 'c9',
    plan: {
      me: [{ d: -4, done: 1, s: 'c2', text: ['Δείξε στον Μάνο έναν πίνακα από την αρχή', 'Show Manos a panel from start to finish'] }, { d: 5, s: 'c2', text: ['Γράψε σε μισή σελίδα τα τρία λάθη που βλέπεις πιο συχνά στους πίνακες', 'Write half a page on the three panel mistakes you see most'] }],
      co: [{ d: 6, s: null, text: ['Κλείσιμο σεμιναρίου για την εργασία σε ύψος', 'Book the work-at-height course'] }, { d: 20, s: 'c5', text: ['Στην επόμενη συντήρηση κλιματισμού να πάει και δεύτερο άτομο', 'Send a second person to the next air-conditioning service'] }],
    },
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
    teamGoal: 'd9',
    plan: {
      me: [{ d: -4, done: 1, s: 'd2', text: ['Δείξε στον Μάνο πώς γράφεις μια δοκιμή', 'Show Manos how you write a test'] }, { d: 5, s: 'd2', text: ['Γράψε σε μισή σελίδα τα τρία λάθη που βλέπεις πιο συχνά στις δοκιμές', 'Write half a page on the three testing mistakes you see most'] }],
      co: [{ d: 6, s: null, text: ['Κλείσιμο εκπαίδευσης για το GDPR', 'Book the GDPR training'] }, { d: 20, s: 'd5', text: ['Στην επόμενη έκδοση να συμμετέχει και δεύτερο άτομο', 'Have a second person join the next release'] }],
    },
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

/* Greek needs the name in several forms: nom ο Νίκος, acc τον Νίκο, voc Νίκο. lv: starting levels, ten technical then six shared; null means the skill is not part of the job.
   pmLv: the same for the construction project management team, where the jobs are split differently. */
const N = null;
export const PEOPLE = [
  { id: 'giorgos', n: ['Γιώργος Α.', 'Giorgos A.'], nom: ['ο Γιώργος', 'Giorgos'], acc: ['τον Γιώργο', 'Giorgos'], voc: ['Γιώργο', 'Giorgos'], pm: ['Διευθυντής έργου', 'Project manager'], con: ['Εργοδηγός', 'Foreman'], soft: ['Επικεφαλής ομάδας', 'Team lead'], lv: [3, 3, 3, 2, N, N, 3, 2, N, 3, 2, 3, 2, 3, 1, 3], pmLv: [2, 1, 3, 3, 2, 1, 2, 3, 1, 3, 2, 3, 2, 3, 1, 3] },
  { id: 'maria', n: ['Μαρία Β.', 'Maria V.'], nom: ['η Μαρία', 'Maria'], acc: ['τη Μαρία', 'Maria'], voc: ['Μαρία', 'Maria'], pm: ['Μηχανικός προγραμματισμού', 'Planning engineer'], con: ['Μηχανικός έργου', 'Project engineer'], soft: ['Υπεύθυνη προϊόντος', 'Product manager'], lv: [N, N, N, 2, N, N, 3, N, N, 2, 3, 3, 3, 3, 2, 2], pmLv: [3, 1, 1, N, N, N, 1, 2, 1, N, 3, 3, 3, 3, 2, 2] },
  { id: 'nikos', n: ['Νίκος Γ.', 'Nikos G.'], nom: ['ο Νίκος', 'Nikos'], acc: ['τον Νίκο', 'Nikos'], voc: ['Νίκο', 'Nikos'], pm: ['Μηχανικός εργοταξίου', 'Site engineer'], con: ['Ηλεκτρολόγος', 'Electrician'], soft: ['Προγραμματιστής', 'Developer'], lv: [2, 1, 2, N, N, N, 1, 2, N, N, 1, 2, 1, 1, 2, 2], pmLv: [1, N, N, 2, 1, 1, 1, N, N, N, 1, 2, 1, 1, 2, 2] },
  { id: 'eleni', n: ['Ελένη Δ.', 'Eleni D.'], nom: ['η Ελένη', 'Eleni'], acc: ['την Ελένη', 'Eleni'], voc: ['Ελένη', 'Eleni'], pm: ['Μηχανικός κόστους', 'Cost engineer'], con: ['Ηλεκτρολόγος', 'Electrician'], soft: ['Προγραμματίστρια', 'Developer'], lv: [2, 2, 1, 1, N, N, 2, N, N, N, 2, 2, 3, 2, 2, 2], pmLv: [1, 2, 0, N, N, N, N, 1, 1, N, 2, 2, 3, 2, 2, 2] },
  { id: 'kostas', n: ['Κώστας Ε.', 'Kostas E.'], nom: ['ο Κώστας', 'Kostas'], acc: ['τον Κώστα', 'Kostas'], voc: ['Κώστα', 'Kostas'], pm: ['Μηχανολόγος μηχανικός', 'Mechanical engineer'], con: ['Ψυκτικός', 'Refrigeration technician'], soft: ['Μηχανικός υποδομών', 'Infrastructure engineer'], lv: [N, N, 1, N, 3, N, N, 1, N, N, 1, 2, 2, 1, 1, 2], pmLv: [N, N, N, 2, 1, 1, 2, N, N, 1, 1, 2, 2, 1, 1, 2] },
  { id: 'anna', n: ['Άννα Ζ.', 'Anna Z.'], nom: ['η Άννα', 'Anna'], acc: ['την Άννα', 'Anna'], voc: ['Άννα', 'Anna'], pm: ['Υπεύθυνη ποιότητας', 'Quality engineer'], con: ['Τεχνικός συντήρησης', 'Maintenance technician'], soft: ['Έλεγχος ποιότητας', 'Quality assurance'], lv: [N, N, 1, N, 1, 1, N, N, N, 1, 2, 2, 2, 3, 3, 1], pmLv: [N, N, N, 1, 3, 1, 1, 1, 2, 1, 2, 2, 2, 3, 3, 1] },
  { id: 'petros', n: ['Πέτρος Η.', 'Petros I.'], nom: ['ο Πέτρος', 'Petros'], acc: ['τον Πέτρο', 'Petros'], voc: ['Πέτρο', 'Petros'], pm: ['Συντονιστής ασφάλειας', 'Safety coordinator'], con: ['Υδραυλικός', 'Plumber'], soft: ['Υποστήριξη πελατών', 'Customer support'], lv: [N, N, N, N, 0, 3, N, 2, N, N, 1, 1, 1, 2, 1, 2], pmLv: [N, N, N, 2, 1, 3, N, 2, N, N, 1, 1, 1, 2, 1, 2] },
  { id: 'sofia', n: ['Σοφία Θ.', 'Sofia T.'], nom: ['η Σοφία', 'Sofia'], acc: ['τη Σοφία', 'Sofia'], voc: ['Σοφία', 'Sofia'], pm: ['Αρχιτέκτονας μηχανικός', 'Architect'], con: ['Ηλεκτρολόγος', 'Electrician'], soft: ['Αναλύτρια', 'Analyst'], lv: [2, N, N, 0, N, N, 1, N, N, N, 2, 2, 1, 2, 2, 1], pmLv: [N, N, N, 1, N, N, 1, N, 1, N, 2, 2, 1, 2, 2, 1] },
  { id: 'manos', n: ['Μάνος Ι.', 'Manos I.'], nom: ['ο Μάνος', 'Manos'], acc: ['τον Μάνο', 'Manos'], voc: ['Μάνο', 'Manos'], pm: ['Ασκούμενος μηχανικός', 'Trainee engineer'], con: ['Βοηθός', 'Assistant'], soft: ['Ασκούμενος', 'Intern'], lv: [1, 0, N, N, N, N, N, 0, N, N, 1, 1, 0, 1, 2, 0], pmLv: [0, N, N, 0, 0, 0, N, N, 1, N, 1, 1, 0, 1, 2, 0] },
  { id: 'katerina', n: ['Κατερίνα Κ.', 'Katerina K.'], nom: ['η Κατερίνα', 'Katerina'], acc: ['την Κατερίνα', 'Katerina'], voc: ['Κατερίνα', 'Katerina'], pm: ['Διαχείριση εγγράφων', 'Document controller'], con: ['Βοηθός', 'Assistant'], soft: ['Ασκούμενη', 'Intern'], lv: [0, N, N, N, N, 0, N, N, 0, N, 2, 1, 1, 1, 2, 1], pmLv: [0, N, N, N, N, N, N, N, 3, 0, 2, 1, 1, 1, 2, 1] },
];
/* who reports to whom. Everyone else reports to Giorgos, the employer */
export const LEADS = { maria: ['eleni', 'katerina'], nikos: ['manos'], petros: ['anna'], kostas: ['sofia'] };
export const startOf = (p, type) => type === 'pm' ? p.pmLv : p.lv;
