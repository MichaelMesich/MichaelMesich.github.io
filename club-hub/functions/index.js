// Backgammon Club Hub — director request emails (v1.2)
// Sends through Brevo. Reads only; never changes requests, grants or clubs.
const {onDocumentWritten, onDocumentCreated, onDocumentUpdated} = require('firebase-functions/v2/firestore');
const {defineSecret, defineString} = require('firebase-functions/params');
const {initializeApp} = require('firebase-admin/app');
const {getFirestore, FieldValue} = require('firebase-admin/firestore');
const {getAuth} = require('firebase-admin/auth');
initializeApp();
const db = getFirestore();

const BREVO_KEY = defineSecret('BREVO_API_KEY');
const ADMIN_EMAIL = defineString('ADMIN_EMAIL', {default: 'mmesich@gmail.com'});
const FROM_EMAIL = defineString('FROM_EMAIL', {default: 'noreply@bgclubhub.com'});
const SITE = 'https://bgclubhub.com';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const wrap = (title, body) => `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#222">
<h2 style="color:#1f5c3a">${esc(title)}</h2>${body}
<p style="color:#888;font-size:12px;margin-top:28px">Backgammon Club Hub · <a href="${SITE}">bgclubhub.com</a></p></div>`;

async function send(eventId, kind, to, toName, subject, html, replyTo) {
  // One email per event, even if the trigger fires twice.
  const logRef = db.collection('mailLog').doc(eventId);
  try { await logRef.create({kind, to, subject, status: 'sending', at: FieldValue.serverTimestamp()}); }
  catch (e) { if (e.code === 6) return; throw e; }   // already sent
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {'api-key': BREVO_KEY.value(), 'content-type': 'application/json', accept: 'application/json'},
    body: JSON.stringify({
      sender: {name: 'Backgammon Club Hub', email: FROM_EMAIL.value()},
      to: [{email: to, ...(toName ? {name: toName} : {})}],
      ...(replyTo ? {replyTo: {email: replyTo}} : {}),
      subject, htmlContent: html, tags: [kind]
    })
  });
  const out = await res.json().catch(() => ({}));
  await logRef.update({status: res.ok ? 'sent' : 'failed', messageId: out.messageId || null,
    error: res.ok ? null : (out.message || ('HTTP ' + res.status))});
  if (!res.ok) console.error('Brevo send failed', res.status, out);
}

async function signInHint(uid) {
  // Name the sign-in they actually used (Google or Microsoft); fall back to a neutral wording.
  try {
    const u = await getAuth().getUser(uid);
    const ids = u.providerData.map(p => p.providerId);
    const n = ids.includes('google.com') ? 'Google' : ids.includes('microsoft.com') ? 'Microsoft' : '';
    if (n) return `Sign in with the same ${n} account you used to apply${u.email ? ' (' + esc(u.email) + ')' : ''}.`;
  } catch (e) { console.warn('getUser failed', e.message); }
  return 'Sign in with the same Google or Microsoft account you used to apply.';
}

async function clubNames(uid) {
  const g = await db.doc('directorGrants/' + uid).get();
  const ids = (g.exists && g.data().clubIds) || [];
  const docs = await Promise.all(ids.map(id => db.doc('clubs/' + id).get()));
  return docs.filter(d => d.exists).map(d => d.data().name || d.id);
}

exports.directorRequestEmails = onDocumentWritten(
  {document: 'accessRequests/{uid}', secrets: [BREVO_KEY], region: 'us-central1'},
  async event => {
    const before = event.data.before.exists ? event.data.before.data() : null;
    const after = event.data.after.exists ? event.data.after.data() : null;
    if (!after) return;
    const name = after.displayName || 'Someone';
    const kindTxt = after.type === 'newClub' ? 'Start a new club' + (after.club?.name ? ': ' + after.club.name : '')
      : after.type === 'joinClub' ? 'Direct an existing club' + (after.clubName ? ': ' + after.clubName : '') : (after.type || '');

    // 1) New or resubmitted request -> notify the administrator
    if (after.status === 'pending' && (!before || before.status !== 'pending')) {
      const again = !!before;
      const rows = [['Name', name], ['Email', after.email], ['Phone', after.phone], ['City', after.city],
        ['Request', kindTxt], ['Message', after.message]].filter(r => r[1]);
      const html = wrap(again ? 'Director request resubmitted' : 'New director request',
        `<table style="border-collapse:collapse">${rows.map(([k, v]) =>
          `<tr><td style="padding:4px 12px 4px 0;color:#666;vertical-align:top">${k}</td><td style="padding:4px 0">${esc(v)}</td></tr>`).join('')}</table>
        <p style="margin-top:20px"><a href="${SITE}/#requests" style="background:#1f5c3a;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">Review in Club Hub → Requests</a></p>`);
      await send(event.id, 'request.admin', ADMIN_EMAIL.value(), '',
        (again ? 'Resubmitted' : 'New') + ' director request: ' + name, html, after.email || null);
      return;
    }

    // 2) Decision made -> tell the applicant
    if (before && before.status === 'pending' && ['approved', 'declined'].includes(after.status) && after.email) {
      let html, subject;
      if (after.status === 'approved') {
        const clubs = await clubNames(event.params.uid);
        subject = "You're approved as a Club Hub director";
        html = wrap('Welcome aboard, ' + name + '!',
          `<p>Your director request has been approved.</p>
           ${clubs.length ? `<p>You can now run tournaments for: <b>${clubs.map(esc).join(', ')}</b></p>` : ''}
           <p>${await signInHint(event.params.uid)}</p>
           <p style="margin-top:20px"><a href="${SITE}" style="background:#1f5c3a;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">Open Club Hub</a></p>
           <p>New to the site? The Help page walks you through your first tournament: <a href="${SITE}/help.html">${SITE}/help.html</a></p>`);
      } else {
        subject = 'Your Club Hub director request';
        html = wrap('About your director request',
          `<p>Hi ${esc(name)}, thanks for your interest in Backgammon Club Hub. Your request wasn't approved at this time.</p>
           ${after.decisionReason ? `<p><b>Note from the administrator:</b><br>${esc(after.decisionReason)}</p>` : ''}
           <p>You can update and resubmit your request any time by signing in at <a href="${SITE}">bgclubhub.com</a>, or simply reply to this email.</p>`);
      }
      await send(event.id, 'request.' + after.status, after.email, name, subject, html, ADMIN_EMAIL.value());
    }
  });

const btn = (href, label) => `<p style="margin-top:20px"><a href="${href}" style="background:#1f5c3a;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">${label}</a></p>`;

// Director access turned off / back on (from Directors -> Edit -> Access active)
exports.directorAccessEmails = onDocumentWritten(
  {document: 'directorGrants/{uid}', secrets: [BREVO_KEY], region: 'us-central1'},
  async event => {
    const before = event.data.before.exists ? event.data.before.data() : null;
    const after = event.data.after.exists ? event.data.after.data() : null;
    if (!before || !after || !after.email) return;          // new grants are covered by the approval email
    const name = after.displayName || 'there';
    if (before.active === true && after.active === false) {
      await send(event.id, 'access.off', after.email, after.displayName || '', 'Your Club Hub director access has been turned off',
        wrap('Your director access has been turned off',
          `<p>Hi ${esc(name)}, your director access to Backgammon Club Hub has been turned off.</p>
           ${after.statusReason ? `<p><b>Reason:</b><br>${esc(after.statusReason)}</p>` : ''}
           <p>Your clubs, players and tournament results are all still saved. If you think this is a mistake or would like access back, just reply to this email.</p>`),
        ADMIN_EMAIL.value());
    } else if (before.active === false && after.active === true) {
      const clubs = await clubNames(event.params.uid);
      await send(event.id, 'access.on', after.email, after.displayName || '', 'Your Club Hub director access is back on',
        wrap('Welcome back, ' + name + '!',
          `<p>Your director access to Backgammon Club Hub has been turned back on.</p>
           ${clubs.length ? `<p>You can run tournaments for: <b>${clubs.map(esc).join(', ')}</b></p>` : ''}
           <p>${await signInHint(event.params.uid)}</p>${btn(SITE, 'Open Club Hub')}`),
        ADMIN_EMAIL.value());
    }
  });

// New bug report / feedback -> alert the administrator (the report itself stays in Club Hub -> Feedback)
exports.feedbackAlert = onDocumentCreated(
  {document: 'feedback/{id}', secrets: [BREVO_KEY], region: 'us-central1'},
  async event => {
    const f = event.data && event.data.data();
    if (!f) return;
    const kind = {bug: '🐞 Bug report', idea: '💡 Suggestion', question: '❓ Question'}[f.type] || 'Feedback';
    const short = String(f.message || '').replace(/\s+/g, ' ').slice(0, 60);
    await send(event.id, 'feedback.admin', ADMIN_EMAIL.value(), '', `${kind} from ${f.name || 'a director'}: ${short}`,
      wrap(kind,
        `<p><b>From:</b> ${esc(f.name || '')} ${f.email ? '&lt;' + esc(f.email) + '&gt;' : ''}</p>
         <div style="white-space:pre-wrap;background:#f4f6f4;border-radius:6px;padding:12px">${esc(f.message)}</div>
         <p style="color:#666;font-size:13px">${esc(f.page || '')} · ${esc(f.version || '')}<br>${esc(f.browser || '')}</p>
         ${btn(SITE + '/#feedback', 'Open the Feedback log')}
         <p style="color:#666;font-size:13px">Reply to this email to answer ${esc(f.name || 'them')} directly.</p>`),
      f.email || null);
  });

// Admin updated a report and ticked "Email this update to them" -> tell the director
const FB_LABEL = {new: 'New', progress: 'In progress', backlog: 'Backlog (saved for later)', done: 'Done', closed: 'Closed'};
exports.feedbackUpdateEmail = onDocumentUpdated(
  {document: 'feedback/{id}', secrets: [BREVO_KEY], region: 'us-central1'},
  async event => {
    const before = event.data.before.data(), f = event.data.after.data();
    if (!f || f.notify !== true || !f.email) return;
    const sameSave = before.reviewedAt && f.reviewedAt && before.reviewedAt.isEqual(f.reviewedAt);
    if (sameSave) return;                                   // only once per admin save
    const st = FB_LABEL[f.status] || f.status;
    const short = String(f.message || '').replace(/\s+/g, ' ').slice(0, 50);
    await send(event.id, 'feedback.update', f.email, f.name || '', `Update on your Club Hub report: ${st}`,
      wrap('Update on your report',
        `<p>Hi ${esc((f.name || 'there').split(' ')[0])}, the status of your report is now <b>${esc(st)}</b>.</p>
         <div style="color:#666;border-left:3px solid #ccc;padding-left:10px;white-space:pre-wrap">${esc(f.message)}</div>
         ${f.reply ? `<p style="margin-top:16px"><b>From the administrator:</b></p><div style="white-space:pre-wrap;background:#f4f6f4;border-radius:6px;padding:12px">${esc(f.reply)}</div>` : ''}
         ${f.doneVersion ? `<p style="color:#666">${f.status === 'done' ? 'Fixed in' : 'Version'} ${esc(f.doneVersion)}${f.status === 'done' ? ' — refresh Club Hub to make sure you have it.' : ''}</p>` : ''}
         ${btn(SITE + '/#myreports', 'See all my reports')}`),
      ADMIN_EMAIL.value());
  });
