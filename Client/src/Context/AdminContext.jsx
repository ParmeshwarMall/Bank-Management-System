import React, { createContext, useContext, useState } from "react";

const AdminContext = createContext();

export const AdminProvider = ({ children }) => {
  const [adminStats, setAdminStats] = useState(null);

  return (
    <AdminContext.Provider value={{ adminStats, setAdminStats }}>
      {children}
    </AdminContext.Provider>
  );
};

export const useAdminContext = () => useContext(AdminContext);
