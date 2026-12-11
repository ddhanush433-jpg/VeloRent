import { Loader2 } from 'lucide-react';

const PageLoader = ({ label = 'Loading' }) => (
  <div className="page-loader" role="status" aria-live="polite">
    <span className="page-loader-mark">
      <Loader2 size={24} className="spin" />
    </span>
    <p>{label}...</p>
  </div>
);

export default PageLoader;
