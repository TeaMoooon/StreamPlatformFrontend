import { useId } from 'react';
import { Link } from 'react-router-dom';
import { BRAND_NAME } from '../../constants/brand';
import { useSidebarPanel } from '../../context/SidebarPanelContext';
import { useAppSelector } from '../../hooks/redux';
import { selectAllNotificationsUnified } from '../../store/actions/NotificationActions';
import './Logo.css';

export const Logo = ({ compact = false }: { compact?: boolean }) => {
  const uid = useId().replace(/:/g, '');
  const bandGradId = `strimeno-band-${uid}`;
  const { streamsTotal } = useSidebarPanel();
  const isLive = streamsTotal > 0;
  const { isAuth } = useAppSelector((state) => state.user);
  const notifications = useAppSelector(selectAllNotificationsUnified);
  const hasUnread = Boolean(isAuth) && notifications.some((n) => !n.isRead);

  return (
    <Link
      to="/"
      aria-label={BRAND_NAME}
      className={`strimeno-logo is-animated${compact ? ' is-compact' : ''}${isLive ? ' is-live' : ''}${
        hasUnread ? ' has-unread' : ''
      }`}
    >
      <svg
        className="strimeno-logo-mark"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={bandGradId} x1="12" y1="10" x2="52" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#6366F1" />
          </linearGradient>
        </defs>

        <g className="strimeno-head-group">
          <g className="strimeno-ear-left">
            <path
              d="M16 24 L14 11 C13.8 9.6 15.3 8.7 16.5 9.4 L26 15 Z"
              fill="#6366F1"
              stroke="#8B5CF6"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path d="M17.5 21 L16.3 13 L23 17 Z" fill="#A855F7" opacity="0.6" />
          </g>

          <g className="strimeno-ear-right">
            <path
              d="M48 24 L50 11 C50.2 9.6 48.7 8.7 47.5 9.4 L38 15 Z"
              fill="#6366F1"
              stroke="#8B5CF6"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path d="M46.5 21 L47.7 13 L41 17 Z" fill="#A855F7" opacity="0.6" />
          </g>

          <path
            d="M13 33 C13 21.5 21.5 13 32 13 C42.5 13 51 21.5 51 33"
            stroke={`url(#${bandGradId})`}
            strokeWidth="4.5"
            strokeLinecap="round"
          />

          <rect x="8.5" y="27" width="6" height="14" rx="3" fill="#8B5CF6" />
          <rect x="49.5" y="27" width="6" height="14" rx="3" fill="#8B5CF6" />

          <path
            d="M32 18 C22.06 18 14 25.61 14 35 C14 38.75 15.29 42.21 17.47 45.02 L15.2 51.3 C14.85 52.27 15.79 53.21 16.76 52.86 L23.38 50.47 C25.95 51.46 28.9 52 32 52 C41.94 52 50 44.39 50 35 C50 25.61 41.94 18 32 18 Z"
            fill="#0F0E1F"
            stroke="#FFFFFF"
            strokeWidth="3"
            strokeLinejoin="round"
          />

          <path
            d="M22.5 36.5 C22.5 33.8 27.5 33.8 27.5 36.5"
            stroke="#FFFFFF"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M41.2 32.8 L36.2 35.3 L41.2 37.8"
            stroke="#A855F7"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {hasUnread ? (
            <circle
              className="strimeno-unread-dot"
              cx="51"
              cy="19"
              r="4.5"
              fill="#A855F7"
              stroke="#0F0E1F"
              strokeWidth="2"
            />
          ) : null}
        </g>
      </svg>
      {compact ? null : <span className="strimeno-logo-text">{BRAND_NAME}</span>}
    </Link>
  );
};
