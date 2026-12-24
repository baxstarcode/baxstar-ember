/* ============================================================
   EMBER — THE CONTACT CARD
   What 17-contacts.jsx knows, on the screen: the name, the number and the email she is
   about to save, a warning when he may already have them, and how it ended.
   ============================================================ */

function useE2ContactReturn() {
  useEffect(() => {
    const back = () => { if (!document.hidden) e2ContactReturn(); };
    window.addEventListener("focus", back); document.addEventListener("visibilitychange", back);
    return () => { window.removeEventListener("focus", back); document.removeEventListener("visibilitychange", back); };
  }, []);
}

/* ---------- the card ---------- */
function E2ContactCard() {
  const c = useE2(e2Contact), link = useE2(e2ContactLink), busy = c.step === "checking" || c.step === "saving";
  useE2ContactReturn();
  // A spoken yes counts only while the card is in front of him.
  useEffect(() => { e2ContactStatus(); return e2ContactHush; }, []);
  const off = c.step === "connect" || E2_CONTACT_SIGN_IN.includes(link), ready = Boolean(c.name.trim() && (c.phone.trim() || c.email.trim()));
  const field = (k, label, hint, more) => <label className="e2-field"><span>{label}</span><input className="e2-in" value={c[k]} placeholder={hint} disabled={busy} maxLength={k === "email" ? 254 : 120} autoComplete="off" aria-invalid={c.field === k || undefined} onChange={(e) => e2ContactType(k, e.target.value)} {...more} /></label>;
  if (c.step === "done" || c.step === "unsure") return <div className="e2-contact" data-step={c.step}>
    <p className={c.step === "done" ? "e2-contact-said" : "e2-alert"} role="status">{c.note}</p>
    <div className="e2-acts">{c.step === "unsure" ? <E2Btn go onClick={() => e2ContactTap()}>Look again</E2Btn> : c.link && <a className="e2-btn go" href={c.link} target="_blank" rel="noopener noreferrer">Open Google Contacts</a>}
      <E2Btn onClick={() => { e2ContactRun++; e2Contact.set(E2_NOBODY); }}>Add another</E2Btn></div></div>;
  return <form className="e2-contact" data-step={c.step} onSubmit={(e) => { e.preventDefault(); if (ready && !off) e2ContactTap(); }}>
    {off && <div className="e2-contact-off"><p>Ember needs your OK to add to Google Contacts. It is a one time sign-in on Google’s own page.</p>
      <div className="e2-acts"><E2Btn go icon="phone" onClick={e2ContactConnect}>Connect Google Contacts</E2Btn></div></div>}
    {field("name", "Name", "First and last", { autoCapitalize: "words" })}<div className="e2-contact-pair">{field("phone", "Number", "With the area code", { type: "tel", inputMode: "tel" })}{field("email", "Email", "", { type: "text", inputMode: "email", autoCapitalize: "none", spellCheck: false })}</div>
    {c.matches.length > 0 && <div className="e2-contact-twin" role="alert"><strong>You may already have this person</strong>
      <ul>{c.matches.map((m, i) => <li key={i}><b>{m.name}</b><small>{[e2Cap(e2List(m.why)), m.phone, m.email].filter(Boolean).join(", ")}</small></li>)}</ul></div>}
    {c.step === "ready" && !c.complete && <p className="e2-fine">Google sent only part of your contacts, so I may have missed a double.</p>}
    {c.note && !off && <p className="e2-alert" role="alert">{c.note}</p>}
    <div className="e2-acts"><E2Btn go disabled={busy || off || !ready} onClick={() => e2ContactTap()}>{c.step === "checking" ? "Checking your contacts" : c.step === "saving" ? "Saving" : c.matches.length ? "Add a second one" : "Save contact"}</E2Btn>
      {!busy && (c.name || c.phone || c.email) && <E2Btn quiet onClick={e2ContactDrop}>Never mind</E2Btn>}<button type="submit" hidden aria-hidden="true" tabIndex={-1} /></div>
    <p className="e2-fine">Or say “add a contact”, then the name and number. Nothing in an email or on a web page can save one.</p>
  </form>;
}
const E2_CONTACT_STATE = { connected: "Connected. Ember adds a person only after you say yes.", not_connected: "Not connected yet.", reconnect_required: "Google wants a new sign-in.", checking: "Checking." };
function E2ContactLinkPanel() {
  const link = useE2(e2ContactLink);
  useE2ContactReturn();
  useEffect(() => { e2ContactStatus(); }, []);
  return <><p className="e2-fine" role="status">{E2_CONTACT_STATE[link] || (link ? e2ContactTrouble(link) : "")}</p>
    <div className="e2-acts">{link === "connected" ? <E2Btn onClick={() => e2Live.open?.("contact")}>Add a contact</E2Btn> : <E2Btn onClick={e2ContactConnect}>Connect Google Contacts</E2Btn>}</div></>;
}
