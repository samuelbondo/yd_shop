import React, { createContext, useContext } from 'react';

const PlatformContext = createContext({
  settings: {
    platform_name: 'Young Devs Market',
    mtn_name: 'Young Devs Ltd',
    airtel_name: 'Young Devs Ltd',
    support_whatsapp: '+250788000000'
  }
});

export const usePlatform = () => useContext(PlatformContext);

export const PlatformProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const settings = {
    platform_name: 'Young Devs Market',
    mtn_name: 'Young Devs Ltd',
    airtel_name: 'Young Devs Ltd',
    support_whatsapp: '+250788000000'
  };

  return (
    <PlatformContext.Provider value={{ settings }}>
      {children}
    </PlatformContext.Provider>
  );
};