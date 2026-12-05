import { createContext, useContext, useState } from "react";

const UserContext = createContext();

export const UserProvider = ({ children }) => {
  const [userDashboardData, setUserDashboardData] = useState(null);

  return (
    <UserContext.Provider value={{ userDashboardData, setUserDashboardData }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUserContext = () => useContext(UserContext);
