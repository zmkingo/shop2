import { useEffect, useRef } from 'react';

export default function useDrawerBackClose(open, onClose, key) {
  const pushedRef = useRef(false);
  const pendingCloseRef = useRef(false);

  useEffect(() => {
    if (!open) return;

    const state = { ...(window.history.state || {}), __drawer_key__: key, __drawer_ts__: Date.now() };
    window.history.pushState(state, '');
    pushedRef.current = true;

    const onPopState = () => {
      if (!pushedRef.current && !pendingCloseRef.current) return;
      pushedRef.current = false;
      pendingCloseRef.current = false;
      onClose();
    };

    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
    };
  }, [open, onClose, key]);

  const closeWithBack = () => {
    if (!pushedRef.current) {
      onClose();
      return;
    }

    pendingCloseRef.current = true;
    window.history.back();

    // fallback: if browser doesn't emit popstate in edge cases
    window.setTimeout(() => {
      if (!pendingCloseRef.current) return;
      pendingCloseRef.current = false;
      pushedRef.current = false;
      onClose();
    }, 150);
  };

  return closeWithBack;
}
