/* Privacy, terms and the data agreement, in Greek and English.
   They say what this website really does, but they are drafts: a lawyer has to read them before real companies sign up.
   Until LEGAL_CHECKED=1 is set, every one of them says so at the top. */
import { cfg } from './config.js';
import { esc } from '../public/js/art.js';

export const DAY = ['28 Δεκεμβρίου 2026', '28 December 2026'];
const p = x => `<p>${x}</p>`, h = x => `<h2>${x}</h2>`, ul = (...x) => `<ul>${x.filter(Boolean).map(i => `<li>${i}</li>`).join('')}</ul>`;
const table = (head, rows) => `<div class="scroll"><table><thead><tr>${head.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((x, i) => i ? `<td>${x}</td>` : `<th scope="row">${x}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const us = L => cfg.legal.name ? [cfg.legal.name, cfg.legal.address, cfg.legal.email].filter(Boolean).map(esc).join(', ') : ['Τα στοιχεία της επιχείρησης δεν έχουν συμπληρωθεί ακόμη.', 'The business details have not been filled in yet.'][L];
export const draft = L => cfg.legal.checked ? '' : `<p class="bar-note">${['Προσχέδιο. Δεν το έχει ελέγξει ακόμη νομικός.', 'Draft. A lawyer has not checked it yet.'][L]}</p>`;

/* Only the services that are switched on here */
const services = L => [
  [esc(cfg.hosting || ['Πάροχος φιλοξενίας', 'Hosting provider'][L]), ['Φιλοξενεί τον ιστότοπο και τη βάση δεδομένων', 'Hosts the website and the database'][L]],
  cfg.googleOn && ['Google', ['Μόνο αν πατήσετε «Συνέχεια με Google». Μας δίνει το όνομα και το email σας', 'Only if you press “Continue with Google”. It gives us your name and email'][L]],
  cfg.mailOn && ['Resend', ['Στέλνει τα email', 'Sends the emails'][L]],
  cfg.aiOn && [cfg.ai.claude ? 'Anthropic (Claude)' : 'OpenAI', ['Απαντά στον προπονητή και γράφει προτάσεις. Για έναν εργαζόμενο, μόνο αν το επιτρέψει ο ίδιος. Τότε παίρνει και όσα έγραψε ότι θέλει από τη δουλειά του. Για την εταιρεία παίρνει όσα γράφει ο διαχειριστής, την περιγραφή της εταιρείας, το πλάνο και αριθμούς ανά δεξιότητα, και για μια νέα λίστα τον κλάδο και τα ονόματα των δεξιοτήτων. Πριν προτείνει κάτι, μπορεί να κάνει αναζήτηση στο web για τον κλάδο, τη θέση και όσα γράφτηκαν. Τα ονόματα της εταιρείας και των ανθρώπων της αφαιρούνται πρώτα', 'Answers for the coach and writes suggestions. For an employee, only if they allow it. Then it also gets what they wrote that they want from their work. For the company, it gets what the manager writes, the description of the company, the plan and numbers per skill, and for a new list the sector and the names of the skills. Before it suggests something, it may search the web for the sector, the job and what was written. The names of the company and its people are taken out first'][L]],
  cfg.slackOn && ['Slack', ['Μόνο αν το συνδέσει η εταιρεία', 'Only if the company connects it'][L]],
  ['Microsoft Teams', ['Μόνο αν το συνδέσει η εταιρεία', 'Only if the company connects it'][L]],
  [['Το ημερολόγιό σας', 'Your calendar app'][L], ['Μόνο αν φτιάξετε σύνδεσμο ημερολογίου. Διαβάζει ονόματα, δεξιότητες, ημερομηνίες και τα βήματα του πλάνου', 'Only if you create a calendar link. It reads names, skills, dates and the steps of the plan'][L]],
  ['Google, Apple, Mozilla, Microsoft', ['Ξυπνούν τη συσκευή σας όταν έχετε ειδοποίηση, μόνο αν τις ανοίξετε. Δεν μαθαίνουν τι λέει', 'Wake your device when there is a notification, only if you turn them on. They don’t learn what it says'][L]],
].filter(Boolean);

export const PRIVACY = {
  title: ['Απόρρητο', 'Privacy'],
  body: L => L === 0 ? [
    h('Ποιοι είμαστε'), p(us(0)),
    h('Ποιος αποφασίζει για τα στοιχεία σας'),
    ul('Για το αρχείο της δουλειάς σας, δηλαδή όνομα, θέση, δεξιότητες, αποδείξεις, στόχους και πιστοποιητικά, υπεύθυνη επεξεργασίας είναι η εταιρεία σας. Εμείς το κρατάμε για λογαριασμό της.', 'Για τον λογαριασμό σας, τον προπονητή, τις προτάσεις προς εσάς, το προσωπικό σας πλάνο, τα σήματα και το αντίγραφο του αρχείου που κρατάτε όταν φύγετε, υπεύθυνοι επεξεργασίας είμαστε εμείς.'),
    h('Τι κρατάμε και για πόσο'),
    table(['Τι', 'Γιατί', 'Για πόσο'], [
      ['Λογαριασμός: όνομα, email ή κινητό, γλώσσα, κωδικός (μόνο ως αποτύπωμα που δεν διαβάζεται)', 'Για να συνδέεστε. Εκτέλεση σύμβασης', 'Μέχρι να διαγράψετε τον λογαριασμό'],
      ['Συνδέσεις: τύπος συσκευής και ώρα', 'Ασφάλεια. Έννομο συμφέρον', '60 ημέρες από την τελευταία χρήση'],
      ['Δεξιότητες, αποδείξεις, στόχοι, πιστοποιητικά', 'Για να ξέρει η εταιρεία ποιος μπορεί να κάνει τι και να το τεκμηριώνει σε ελέγχους. Τη νομική βάση την ορίζει η εταιρεία', 'Όσο ορίζει η εταιρεία'],
      ['Το προσωπικό σας πλάνο: βήματα και ημερομηνίες', 'Για να σας τα θυμίζει. Εκτέλεση σύμβασης', 'Μέχρι να τα σβήσετε'],
      ['Όσα γράφετε στον προπονητή ή για προτάσεις, και οι απαντήσεις του AI', 'Για να σας απαντήσει. Συγκατάθεση', 'Μέχρι να τα σβήσετε. Από τις προτάσεις κρατάμε μόνο την τελευταία'],
      ['Email και ειδοποιήσεις που σας στείλαμε', 'Για να μη στέλνουμε το ίδιο δύο φορές. Έννομο συμφέρον', 'Το κείμενο 30 ημέρες, το ότι στάλθηκαν 400'],
    ]),
    p('Τη διεύθυνση IP την κρατάμε μόνο στη μνήμη, το πολύ για 24 ώρες, για να μην δοκιμάζει κανείς κωδικούς στη σειρά. Ο πάροχος φιλοξενίας μπορεί να κρατά δικά του τεχνικά αρχεία.'),
    h('Ποιος βλέπει τι'),
    ul('Σε κάθε εταιρεία ο καθένας έχει κάποιον από πάνω του, ως τον εργοδότη. Τις επιβεβαιωμένες δεξιότητες, τους στόχους και τα πιστοποιητικά σας τα βλέπουν όσοι είναι πάνω από εσάς: ο προϊστάμενός σας, όσοι είναι πάνω από εκείνον και ο εργοδότης. Ο εργοδότης μπορεί να δώσει πλήρη πρόσβαση και σε έναν συνέταιρο ή υπεύθυνο προσωπικού. Στη σελίδα σας βλέπετε τα ονόματά τους.', 'Αν κανείς στην εταιρεία δεν μπορεί να επιβεβαιώσει μια απόδειξη, ο εργαζόμενος μπορεί να στείλει ο ίδιος έναν σύνδεσμο σε κάποιον εκτός εταιρείας. Ο σύνδεσμος δείχνει μόνο αυτή την απόδειξη, το όνομά του και την εταιρεία, και ισχύει 14 ημέρες. Κρατάμε το όνομα, την ιδιότητα και το σχόλιο όποιου απαντά.', 'Μια απόδειξη που περιμένει τη βλέπει μόνο ο συνάδελφος που μπορεί να την επιβεβαιώσει. Αν δεν επιβεβαιωθεί, η εταιρεία δεν βλέπει το περιεχόμενό της.', 'Οι συνάδελφοι δίπλα σας ή από κάτω σας δεν σας βλέπουν στο LiveSkill. Με μία εξαίρεση: όποιος μπορεί να επιβεβαιώσει μια απόδειξη που στέλνετε βλέπει εκείνη την απόδειξη και το όνομά σας, και το δικό του όνομα φαίνεται στην απάντησή του. Για όσους είναι πάνω από εσάς βλέπετε μόνο όνομα, θέση και αν μπορούν να επιβεβαιώσουν μια δεξιότητα.', 'Τις προτάσεις προς εσάς, το προσωπικό σας πλάνο, τον προπονητή, τις εβδομάδες στη σειρά και την πρόοδο τα βλέπετε μόνο εσείς.', 'Το πλάνο της εταιρείας το βλέπει μόνο ο εργοδότης και όποιος έχει πλήρη πρόσβαση. Αν της προτείνετε μια δεξιότητα, βλέπουν το όνομά σας.', 'Όποιος λειτουργεί το LiveSkill βλέπει μόνο αριθμούς ανά εταιρεία, και το όνομα και το email του υπευθύνου μιας νέας εταιρείας μέχρι να ενεργοποιηθεί. Στη βάση δεδομένων έχει πρόσβαση μόνο για τεχνικούς λόγους.'),
    h('Τι δεν κάνουμε'),
    ul('Δεν διαβάζουμε μηνύματα ή email στο παρασκήνιο. Από το Slack και το Teams φτάνει μόνο το μήνυμα που διαλέγετε.', 'Δεν βαθμολογούμε και δεν κατατάσσουμε ανθρώπους, και δεν παίρνει κανένας αλγόριθμος αποφάσεις για εσάς. Οι προτάσεις προς την εταιρεία δεν αφορούν ποτέ συγκεκριμένο άτομο.', 'Δεν πουλάμε στοιχεία και δεν έχουμε διαφημίσεις.'),
    h('Υπηρεσίες που χρησιμοποιούμε'), table(['Υπηρεσία', 'Τι κάνει'], services(0)),
    p('Κάποιες έχουν έδρα εκτός Ευρωπαϊκής Ένωσης. Η μεταφορά γίνεται μόνο με τις εγγυήσεις των άρθρων 45 και 46 του ΓΚΠΔ.'),
    h('Σήματα για το LinkedIn'), p('Αν φτιάξετε σήμα, δημιουργείται δημόσια σελίδα με το όνομα που διαλέγετε, τη δεξιότητα, το επίπεδο και την ημερομηνία. Την αποσύρετε όποτε θέλετε και τότε δεν ανοίγει πια.'),
    h('Cookies'), p('Ένα μόνο, το «liveskill», για να μένετε συνδεδεμένοι έως 60 ημέρες. Η γλώσσα και το θέμα αποθηκεύονται στον browser σας. Δεν υπάρχουν cookies παρακολούθησης.'),
    h('Τα δικαιώματά σας'), p('Μπορείτε να ζητήσετε πρόσβαση, διόρθωση, διαγραφή, περιορισμό, φορητότητα, και να αντιταχθείτε. Όλα τα στοιχεία σας τα κατεβάζετε από τη σελίδα «Λογαριασμός», όπου κλείνετε και τις απαντήσεις AI ή διαγράφετε τον λογαριασμό. Για το αρχείο της δουλειάς σας απευθύνεστε στην εταιρεία σας και εμείς τη βοηθάμε να απαντήσει. Αν θεωρείτε ότι κάτι δεν έγινε σωστά, μπορείτε να κάνετε καταγγελία στην <a href="https://www.dpa.gr" target="_blank" rel="noopener">Αρχή Προστασίας Δεδομένων Προσωπικού Χαρακτήρα</a>.'),
  ].join('') : [
    h('Who we are'), p(us(1)),
    h('Who decides about your data'),
    ul('For your work record, meaning your name, job title, skills, proofs, goals and certificates, your company is the controller. We keep it on the company’s behalf.', 'For your account, the coach, the suggestions to you, your own plan, your badges and the copy of your record that you keep when you leave, we are the controller.'),
    h('What we keep and for how long'),
    table(['What', 'Why', 'For how long'], [
      ['Account: name, email or mobile number, language, password (only as a fingerprint that cannot be read back)', 'So that you can sign in. Performance of a contract', 'Until you delete your account'],
      ['Sign-ins: type of device and time', 'Security. Legitimate interest', '60 days from the last use'],
      ['Skills, proofs, goals, certificates', 'So that the company knows who can do what and can show it in audits. The company sets the legal basis', 'As long as the company decides'],
      ['Your own plan: steps and dates', 'To remind you of them. Performance of a contract', 'Until you delete them'],
      ['What you write to the coach or for suggestions, and the AI’s answers', 'To answer you. Consent', 'Until you delete them. Of the suggestions, we keep only the last one'],
      ['Emails and notifications we sent you', 'So that we don’t send the same thing twice. Legitimate interest', 'The text for 30 days, the fact that it was sent for 400'],
    ]),
    p('We keep your IP address only in memory, for 24 hours at most, so that nobody can try passwords one after the other. The hosting provider may keep technical logs of its own.'),
    h('Who sees what'),
    ul('Everyone in a company has someone above them, up to the employer. Your confirmed skills, goals and certificates are seen by the people above you: your supervisor, whoever is above them, and the employer. The employer may also give full access to a partner or an HR person. On your page you see their names.', 'If nobody in the company can confirm a proof, the employee can send a link to someone outside. The link shows only that proof, their name and the company, and works for 14 days. We keep the name, role and comment of whoever answers.', 'A proof that is waiting is seen only by the colleague who can confirm it. If it is not confirmed, nobody above you sees what was in it.', 'Colleagues next to you or below you do not see you in LiveSkill. The one exception: whoever can confirm a proof that you send sees that proof and your name, and their name appears on their answer. Of the people above you, you see only the name and job title, and whether they can confirm a skill.', 'Only you see the suggestions to you, your own plan, the coach, your weeks in a row and your progress.', 'Only the employer, and whoever has full access, sees the company’s plan. If you suggest a skill to the company, they see your name.', 'Whoever runs LiveSkill sees only numbers per company, and the name and email of the owner of a new company until it is activated. They access the database only for technical reasons.'),
    h('What we don’t do'),
    ul('We don’t read messages or email in the background. From Slack and Teams, only the message you choose arrives.', 'We don’t score or rank people, and no algorithm makes decisions about you. Suggestions to the company are never about a particular person.', 'We don’t sell data and there are no ads.'),
    h('Services we use'), table(['Service', 'What it does'], services(1)),
    p('Some are based outside the European Union. Data is transferred only with the safeguards of Articles 45 and 46 GDPR.'),
    h('Badges for LinkedIn'), p('If you make a badge, a public page is created with the name you choose, the skill, the level and the date. You can withdraw it any time, and then it no longer opens.'),
    h('Cookies'), p('Just one, “liveskill”, which keeps you signed in for up to 60 days. Language and theme are stored in your browser. There are no tracking cookies.'),
    h('Your rights'), p('You can ask for access, correction, deletion, restriction and portability, and you can object. You can download all your data on the “Account” page, where you can also turn off AI answers or delete your account. For your work record, contact your company and we help it to answer. If you think something was not done right, you can complain to the <a href="https://www.dpa.gr/en" target="_blank" rel="noopener">Hellenic Data Protection Authority</a>.'),
  ].join(''),
};

export const TERMS = {
  title: ['Όροι χρήσης', 'Terms of use'],
  body: L => L === 0 ? [
    h('Τι είναι το LiveSkill'), p('Ένα αρχείο δεξιοτήτων για εταιρείες και εργαζομένους. Ο εργαζόμενος στέλνει αποδείξεις από τη δουλειά του και ένας συνάδελφος που έχει ήδη το ίδιο επίπεδο τις επιβεβαιώνει.'), p(`Το λειτουργεί: ${us(0)}`),
    h('Τι δεν είναι'), ul('Η επιβεβαίωση είναι η γνώμη ενός συναδέλφου. Δεν είναι άδεια, πιστοποίηση ή ασφάλεια εργασίας.', 'Δεν αντικαθιστά τις άδειες, την εκπαίδευση και τα μέτρα που ζητά ο νόμος. Η εταιρεία αποφασίζει ποιος κάνει ποια δουλειά και έχει την ευθύνη.', 'Ο προπονητής και οι προτάσεις μπορεί να κάνουν λάθος. Για ρεύμα, ύψος, αέριο, ψυκτικά και ανυψωτικά ρωτάτε πάντα τον υπεύθυνο.'),
    h('Τι ανεβάζετε'), ul('Μόνο αποδείξεις από τη δική σας δουλειά, που έχετε δικαίωμα να μοιραστείτε.', 'Όχι πρόσωπα, πινακίδες, διευθύνσεις πελατών, κωδικούς ή απόρρητα έγγραφα.', 'Ό,τι ανεβάζετε μένει δικό σας ή της εταιρείας σας. Εμείς το κρατάμε μόνο για να λειτουργεί η υπηρεσία.'),
    h('Ο λογαριασμός σας'), p('Είναι προσωπικός. Μη δίνετε τον κωδικό σας σε άλλον, γιατί οι επιβεβαιώσεις γράφονται στο όνομά σας. Μια επιβεβαίωση που δεν είναι αληθινή μπορεί να ανακληθεί.'),
    h('Τι πρέπει να κάνει η εταιρεία'), ul('Να ενημερώσει τους εργαζομένους πριν τους προσθέσει: τι κρατά το LiveSkill και ποιος το βλέπει.', 'Να μη χρησιμοποιεί το LiveSkill ως μοναδικό λόγο για απόλυση, μισθό ή βάρδιες.', 'Να αποδεχτεί τη <a href="/data-agreement">συμφωνία επεξεργασίας δεδομένων</a>.'),
    h('Χρέωση'), p('Αν υπάρχει χρέωση, συμφωνείται γραπτώς με την εταιρεία πριν ξεκινήσει. Οι εργαζόμενοι δεν πληρώνουν.'),
    h('Διαθεσιμότητα και ευθύνη'), p('Κάνουμε ό,τι μπορούμε για να λειτουργεί η υπηρεσία χωρίς διακοπές, αλλά δεν το εγγυόμαστε. Κρατάτε δικό σας αντίγραφο με το «Κατέβασμα όλων». Η ευθύνη μας περιορίζεται όσο το επιτρέπει ο νόμος και δεν περιορίζεται για δόλο ή βαριά αμέλεια.'),
    h('Τέλος'), p('Η εταιρεία σταματά όποτε θέλει: κατεβάζει τα στοιχεία της και τη διαγράφει ο υπεύθυνος από τις ρυθμίσεις. Μπορούμε να κλείσουμε λογαριασμό που παραβιάζει τους όρους, αφού ειδοποιήσουμε. Αν αλλάξουμε τους όρους, σας ενημερώνουμε 30 ημέρες πριν.'),
    h('Δίκαιο'), p('Ισχύει το ελληνικό δίκαιο. Αρμόδια είναι τα δικαστήρια της Αθήνας, εκτός αν ο νόμος ορίζει κάτι άλλο.'),
  ].join('') : [
    h('What LiveSkill is'), p('A skills record for companies and employees. An employee sends proof from their work, and a colleague who already has that level confirms it.'), p(`Run by: ${us(1)}`),
    h('What it is not'), ul('A confirmation is a colleague’s opinion. It is not a licence, a certification or a safety measure.', 'It does not replace the licences, training and measures that the law requires. The company decides who does which job and is responsible for it.', 'The coach and the suggestions can be wrong. For electricity, heights, gas, refrigerants and lifting, always ask the person in charge.'),
    h('What you upload'), ul('Only proof from your own work that you have the right to share.', 'No faces, number plates, customers’ addresses, passwords or confidential documents.', 'What you upload stays yours or your company’s. We keep it only so that the service works.'),
    h('Your account'), p('It is personal. Don’t give your password to anyone, because confirmations are recorded in your name. A confirmation that is not true can be withdrawn.'),
    h('What the company must do'), ul('Tell employees before adding them what LiveSkill keeps and who sees it.', 'Not use LiveSkill as the only reason for dismissal, pay or shifts.', 'Accept the <a href="/data-agreement">data processing agreement</a>.'),
    h('Price'), p('If there is a charge, it is agreed in writing with the company before it starts. Employees don’t pay.'),
    h('Availability and liability'), p('We do our best to keep the service running, but we don’t guarantee it. Keep your own copy with “Download everything”. Our liability is limited as far as the law allows, and not for intent or gross negligence.'),
    h('Ending'), p('The company can stop any time: it downloads its data and the account owner deletes the company from its settings. We may close an account that breaks these terms, after giving notice. If we change the terms, we tell you 30 days before.'),
    h('Law'), p('Greek law applies. The courts of Athens are competent, unless the law says otherwise.'),
  ].join(''),
};

export const AGREEMENT = {
  title: ['Συμφωνία επεξεργασίας δεδομένων', 'Data processing agreement'],
  body: L => L === 0 ? [
    p('Σύμφωνα με το άρθρο 28 του ΓΚΠΔ. Ισχύει ανάμεσα στην εταιρεία που δημιουργεί λογαριασμό («η εταιρεία», υπεύθυνη επεξεργασίας) και σε όποιον λειτουργεί το LiveSkill («εμείς», εκτελών την επεξεργασία).'), p(us(0)),
    h('Τι επεξεργαζόμαστε'), ul('Ποιων: εργαζομένων και συνεργατών της εταιρείας.', 'Τι: όνομα, θέση, email ή κινητό, δεξιότητες και επίπεδα, αποδείξεις με φωτογραφίες, έγγραφα και συνδέσμους, σχόλια, στόχους, πιστοποιητικά και ημερομηνίες λήξης, το πλάνο της εταιρείας.', 'Γιατί: για το αρχείο δεξιοτήτων, τις προτάσεις, τις υπενθυμίσεις και τον φάκελο ελέγχου.', 'Για πόσο: όσο η εταιρεία έχει λογαριασμό.'),
    h('Τι υποχρεούμαστε να κάνουμε'), ul('Επεξεργαζόμαστε τα στοιχεία μόνο για τους σκοπούς αυτούς και με τις εντολές της εταιρείας, που δίνονται μέσα από την υπηρεσία ή γραπτώς.', 'Όποιος από εμάς έχει πρόσβαση δεσμεύεται από εμπιστευτικότητα.', 'Βοηθάμε την εταιρεία να απαντά σε αιτήματα εργαζομένων και να κάνει εκτίμηση αντικτύπου αν χρειάζεται.', 'Ειδοποιούμε την εταιρεία για παραβίαση στοιχείων χωρίς αδικαιολόγητη καθυστέρηση και το αργότερο σε 48 ώρες αφότου τη μάθουμε.', 'Δίνουμε κάθε πληροφορία που χρειάζεται για να φανεί ότι τηρούμε τη συμφωνία και δεχόμαστε ελέγχους.'),
    h('Μέτρα ασφάλειας'), ul('Κρυπτογραφημένη σύνδεση. Οι κωδικοί αποθηκεύονται μόνο ως αποτύπωμα.', 'Η ίδια η βάση δεδομένων αρνείται σε κάθε εταιρεία τις εγγραφές των άλλων, σε κάθε άτομο τις εγγραφές όσων δεν είναι από κάτω του, και σε όλους τα προσωπικά ενός εργαζομένου.', 'Όριο προσπαθειών στη σύνδεση και προσκλήσεις που ισχύουν μία φορά.', 'Ιστορικό με το ποιος άλλαξε τι.', 'Οι φωτογραφίες μικραίνουν πριν σταλούν και χάνουν την τοποθεσία τους.'),
    h('Υπηρεσίες που χρησιμοποιούμε'), table(['Υπηρεσία', 'Τι κάνει'], services(0)), p('Ενημερώνουμε την εταιρεία 30 ημέρες πριν προσθέσουμε ή αλλάξουμε μία, ώστε να μπορεί να αντιταχθεί.'),
    h('Στο τέλος'), p('Η εταιρεία κατεβάζει όλα τα στοιχεία και τα διαγράφει η ίδια από τις ρυθμίσεις. Αν δεν το κάνει, τα διαγράφουμε όταν μας το ζητήσει γραπτώς. Τα αντίγραφα ασφαλείας του παρόχου σβήνονται με τον δικό τους κύκλο.'),
  ].join('') : [
    p('Under Article 28 GDPR. It applies between the company that opens an account (“the company”, controller) and whoever runs LiveSkill (“we”, processor).'), p(us(1)),
    h('What we process'), ul('Whose data: the company’s employees and collaborators.', 'What: name, job title, email or mobile number, skills and levels, proofs with photos, documents and links, comments, goals, certificates and expiry dates, the company’s plan.', 'Why: for the skills record, the suggestions, the reminders and the audit file.', 'For how long: as long as the company has an account.'),
    h('What we must do'), ul('We process the data only for these purposes and on the company’s instructions, given through the service or in writing.', 'Anyone on our side who has access is bound by confidentiality.', 'We help the company answer employees’ requests and carry out an impact assessment if one is needed.', 'We tell the company about a data breach without undue delay, and at the latest within 48 hours of learning of it.', 'We give any information needed to show that we keep this agreement, and we accept audits.'),
    h('Security measures'), ul('Encrypted connection. Passwords are stored only as a fingerprint.', 'The database itself refuses each company the rows of the others, and refuses each person the rows of anyone who is not below them, and refuses everyone the private rows of an employee.', 'A limit on sign-in attempts, and invitations that work once.', 'A history of who changed what.', 'Photos are made smaller before they are sent and lose their location.'),
    h('Services we use'), table(['Service', 'What it does'], services(1)), p('We tell the company 30 days before we add or change one, so that it can object.'),
    h('At the end'), p('The company downloads all its data and deletes it from its settings. If it does not, we delete it when asked in writing. The hosting provider’s backups are erased on their own cycle.'),
  ].join(''),
};
