import { useState, useEffect } from 'react';
import { Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom'; // 🌟 Ajout de useLocation et useNavigate
import { LayoutGrid, ClipboardList, PackagePlus, Scale, CheckCircle2 } from 'lucide-react';

import { ProductCatalog } from './pages/ProductCatalog';
import { ProductDetails } from './pages/ProductDetails';
import { StockGridEntry } from './components/StockGridEntry';
import { AuditLog } from './pages/AuditLog';

export const App = () => {
  const location = useLocation(); // 🌟 Permet de lire la page actuelle et son "state"
  const navigate = useNavigate(); // 🌟 Permet de nettoyer le state après lecture

  // État pour gérer l'affichage du pop-up de succès
  const [toast, setToast] = useState<{ show: boolean; message: string }>({
    show: false,
    message: '',
  });

  // 🌟 NOUVEAU : Écouteur de navigation pour attraper les messages de succès
  useEffect(() => {
    if (location.state?.successMessage) {
      // 1. On affiche le toast avec le message reçu
      setToast({ show: true, message: location.state.successMessage });

      // 2. IMPORTANT : On efface le message de l'historique pour éviter
      // qu'il ne réapparaisse si l'utilisateur rafraîchit la page (F5)
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location, navigate]);

  // Fermeture automatique du pop-up après 3 secondes
  useEffect(() => {
    if (toast.show) {
      const timer = setTimeout(() => {
        setToast({ show: false, message: '' });
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [toast.show]);

  useEffect(() => {
    const handleCustomToast = (event: Event) => {
      const customEvent = event as CustomEvent<{ message: string }>;
      if (customEvent.detail?.message) {
        setToast({ show: true, message: customEvent.detail.message });
      }
    };

    // Écoute l'événement global
    window.addEventListener('show-toast', handleCustomToast);

    return () => {
      window.removeEventListener('show-toast', handleCustomToast);
    };
  }, []);

  return (
    <div style={{ fontFamily: 'sans-serif', minHeight: '100vh', backgroundColor: '#fcfcfc' }}>

      {/* BARRE DE NAVIGATION */}
      <nav style={{
        backgroundColor: '#1a1a1a', padding: '15px 20px', display: 'flex', gap: '25px', alignItems: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
      }}>
        <Link to="/" style={navLinkStyle}><LayoutGrid size={18} /> <span>StockLine Catalogue</span></Link>
        <Link to="/journal" style={navLinkStyle}><ClipboardList size={18} /> <span>Journal d'Audit</span></Link>
        <Link to="/supplies" style={navLinkStyle}><PackagePlus size={18} /> <span>Approvisionnement</span></Link>
        <Link to="/inventory" style={navLinkStyle}><Scale size={18} /> <span>Inventaire</span></Link>
      </nav>

      {/* LE POP-UP DE NOTIFICATION (TOAST) */}
      {toast.show && (
        <div style={{
          position: 'fixed', bottom: '20px', right: '20px', backgroundColor: '#2ec4b6', color: 'white',
          padding: '12px 20px', borderRadius: '6px', boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          display: 'flex', alignItems: 'center', gap: '10px', zIndex: 2000, fontWeight: 'bold', fontSize: '14px'
        }}>
          <CheckCircle2 size={18} />
          {toast.message}
        </div>
      )}

      {/* ZONE DE CONTENU PRINCIPALE */}
      <div style={{ padding: '20px' }}>
        <Routes>
          <Route path="/" element={<ProductCatalog />} />
          <Route path="/products/:reference" element={<ProductDetails />} />
          <Route path="/journal" element={<AuditLog/>} />
          <Route path="/supplies" element={<StockGridEntry mode="SUPPLY" />} />
          <Route path="/inventory" element={<StockGridEntry mode="INVENTORY" />} />
        </Routes>
      </div>
    </div>
  );
};

const navLinkStyle: React.CSSProperties = {
  color: '#e0e0e0', textDecoration: 'none', fontWeight: 'bold', fontSize: '15px', display: 'flex', alignItems: 'center', gap: '8px',
};
