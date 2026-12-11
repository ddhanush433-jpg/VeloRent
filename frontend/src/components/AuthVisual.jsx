import { Check, ShieldCheck, Star } from 'lucide-react';

const AuthVisual = ({ eyebrow = 'VeloRent', title, copy, points = [] }) => (
  <div className="auth-visual">
    <img src="/images/auth-side.jpg" alt="Inside a premium rental car" />
    <div className="auth-visual-overlay">
      <span className="eyebrow eyebrow-light">
        <ShieldCheck size={14} /> {eyebrow}
      </span>
      <h2>{title}</h2>
      <p>{copy}</p>
      <ul>
        {points.map((point) => (
          <li key={point}>
            <Check size={15} /> {point}
          </li>
        ))}
      </ul>
      <div className="auth-visual-rating">
        <span>
          <Star size={14} fill="currentColor" />
          <Star size={14} fill="currentColor" />
          <Star size={14} fill="currentColor" />
          <Star size={14} fill="currentColor" />
          <Star size={14} fill="currentColor" />
        </span>
        <p>4.9 out of 5 · 2,400+ verified trips</p>
      </div>
    </div>
  </div>
);

export default AuthVisual;
