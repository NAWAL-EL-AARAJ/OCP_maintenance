import { createContext, useContext, useState, useCallback } from "react";

const ChatPageContext = createContext(null);

export function ChatPageProvider({ children }) {
  const [pageContext, setPageContextState] = useState(null);

  // Référence stable : évite de redéclencher les useEffect des pages qui l'appellent.
  const setPageContext = useCallback((ctx) => setPageContextState(ctx), []);
  const clearPageContext = useCallback(() => setPageContextState(null), []);

  return (
    <ChatPageContext.Provider value={{ pageContext, setPageContext, clearPageContext }}>
      {children}
    </ChatPageContext.Provider>
  );
}

// Toujours retourner un objet stable même hors provider, pour ne pas faire planter
// un composant qui l'utiliserait avant que MainLayout ne soit monté.
const FALLBACK = { pageContext: null, setPageContext: () => {}, clearPageContext: () => {} };

export const useChatPageContext = () => useContext(ChatPageContext) || FALLBACK;
