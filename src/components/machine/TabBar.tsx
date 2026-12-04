import { useNavigate } from 'react-router-dom';
import { StopwatchIcon, TrayIcon } from './MachineIcons';
import styles from './TabBar.module.css';

export function TabBar({ active }: { active: 'home' | 'studio' }) {
  const navigate = useNavigate();
  return (
    <nav className={styles.bar} aria-label="Sections">
      <button
        type="button"
        className={[styles.tab, active === 'home' ? styles.active : ''].join(' ')}
        aria-current={active === 'home' ? 'page' : undefined}
        onClick={() => active !== 'home' && navigate('/', { replace: true })}
      >
        <TrayIcon width={22} height={22} />
        <span>Home</span>
      </button>
      <button
        type="button"
        className={[styles.tab, active === 'studio' ? styles.active : ''].join(' ')}
        aria-current={active === 'studio' ? 'page' : undefined}
        onClick={() => active !== 'studio' && navigate('/studio', { replace: true })}
      >
        <StopwatchIcon width={20} height={20} />
        <span>Studio</span>
      </button>
    </nav>
  );
}
