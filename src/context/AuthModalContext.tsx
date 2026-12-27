import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import { ModalComponent } from '../components/modal/ModalComponent';
import { AUTH_MODAL_TITLE } from '../constants/brand';

type AuthModalContextType = {
  openAuth: (tab?: 0 | 1) => void;
  closeAuth: () => void;
};

const AuthModalContext = createContext<AuthModalContextType | undefined>(undefined);

export const AuthModalProvider = ({ children }: { children: ReactNode }) => {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<0 | 1>(0);

  const openAuth = useCallback((nextTab: 0 | 1 = 0) => {
    setTab(nextTab);
    setOpen(true);
  }, []);

  const closeAuth = useCallback(() => setOpen(false), []);

  const value = useMemo(() => ({ openAuth, closeAuth }), [openAuth, closeAuth]);

  return (
    <AuthModalContext.Provider value={value}>
      {children}
      <ModalComponent open={open} setOpen={setOpen} initialTab={tab} title={AUTH_MODAL_TITLE} />
    </AuthModalContext.Provider>
  );
};

export const useAuthModal = () => {
  const ctx = useContext(AuthModalContext);
  if (!ctx) throw new Error('useAuthModal must be used within AuthModalProvider');
  return ctx;
};
