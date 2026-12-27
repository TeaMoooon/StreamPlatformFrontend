import { Link } from 'react-router-dom';
import { ReactComponent as LogoImg } from '../../img/logo.svg';
import { BRAND_NAME } from '../../constants/brand';

export const Logo = ({ compact = false }: { compact?: boolean }) => {
  return (
    <Link
      to="/"
      aria-label={BRAND_NAME}
      style={{ display: 'flex', gap: compact ? 0 : '12px', alignItems: 'center', flexShrink: 0 }}
    >
      <LogoImg width={compact ? 22 : 16} height={compact ? 22 : 16} />
      {compact ? null : <span style={{ fontSize: '20px', fontWeight: 700 }}>{BRAND_NAME}</span>}
    </Link>
  );
};
