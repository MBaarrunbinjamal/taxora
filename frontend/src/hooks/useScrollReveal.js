import { useEffect, useRef, useState } from 'react';
export function useScrollReveal(options = {}) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    if (typeof IntersectionObserver === 'undefined') { setVisible(true); return undefined; }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setVisible(true); observer.unobserve(entry.target); }
    }, { threshold: 0.12, root: null, rootMargin: '0px', ...options });
    observer.observe(node);
    return () => observer.disconnect();
  }, [options.threshold, options.rootMargin]);
  return { ref, visible };
}
