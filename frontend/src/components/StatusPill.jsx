import { label } from '../format.js';

export default function StatusPill({ status }) {
  return <span className={`pill pill-${status.toLowerCase()}`}>{label(status)}</span>;
}
