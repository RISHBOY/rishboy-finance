import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import { APP_VERSION, RELEASE_NOTES } from '../config/appVersion';

const SEEN_VERSION_KEY = 'finance-seen-version';

export default function WhatsNew() {
  const [visible, setVisible] = useState(() => localStorage.getItem(SEEN_VERSION_KEY) !== APP_VERSION);
  const [expanded, setExpanded] = useState(false);

  if (!visible) return null;

  function dismiss() {
    localStorage.setItem(SEEN_VERSION_KEY, APP_VERSION);
    setVisible(false);
  }

  return (
    <section className="whats-new-notice" aria-label="What's new">
      <div className="whats-new-icon"><Sparkles size={18} /></div>
      <div className="whats-new-copy">
        <strong>MR RISHBOY Finance updated · v{APP_VERSION}</strong>
        <span>See what’s new in this release.</span>
        {expanded && <ul>{RELEASE_NOTES.map(note => <li key={note}>{note}</li>)}</ul>}
      </div>
      <button type="button" className="whats-new-action" onClick={() => setExpanded(value => !value)}>
        {expanded ? <><ChevronUp size={16} /> Less</> : <><ChevronDown size={16} /> What's New</>}
      </button>
      <button type="button" className="whats-new-dismiss" onClick={dismiss} aria-label="Dismiss update notice">
        <Check size={17} />
      </button>
    </section>
  );
}
