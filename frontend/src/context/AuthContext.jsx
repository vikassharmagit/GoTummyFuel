import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => {
    return localStorage.getItem('gtf_token') || null;
  });

  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('gtf_user');
    try {
      return savedUser ? JSON.parse(savedUser) : null;
    } catch (e) {
      return null;
    }
  });

  useEffect(() => {
    if (token) {
      localStorage.setItem('gtf_token', token);
    } else {
      localStorage.removeItem('gtf_token');
    }
    if (user) {
      localStorage.setItem('gtf_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('gtf_user');
    }
  }, [token, user]);

  const login = (tokenData, userData) => {
    localStorage.setItem('gtf_token', tokenData);
    localStorage.setItem('gtf_user', JSON.stringify(userData));
    setToken(tokenData);
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('gtf_token');
    localStorage.removeItem('gtf_user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isAuthenticated: !!token }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
