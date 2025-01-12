import { useEffect, useState } from 'react';

export const MOBILE_BREAKPOINT = 800;

export const isMobile = () => {
  return window.innerWidth < MOBILE_BREAKPOINT;
};

export const mobileStyle = (e) => `
    @media (max-width: ${MOBILE_BREAKPOINT}px){
        ${e}
        .polotno-mobile & {
            ${e}
        }
    }
`;

export const useMobile = () => {
  const [isMobileView, setIsMobileView] = useState(isMobile());

  useEffect(() => {
    const handleResize = () => {
      setIsMobileView(isMobile());
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return isMobileView;
};
