import { Link } from 'react-router-dom';

const EmptyState = ({ icon: Icon, title, text, actionLabel, actionTo, onAction }) => (
  <div className="empty-state">
    {Icon ? (
      <span className="empty-icon">
        <Icon size={26} strokeWidth={1.8} />
      </span>
    ) : null}
    <h3>{title}</h3>
    <p>{text}</p>
    {actionLabel && actionTo ? (
      <Link to={actionTo} className="btn btn-primary btn-sm">
        {actionLabel}
      </Link>
    ) : null}
    {actionLabel && onAction ? (
      <button type="button" className="btn btn-primary btn-sm" onClick={onAction}>
        {actionLabel}
      </button>
    ) : null}
  </div>
);

export default EmptyState;
