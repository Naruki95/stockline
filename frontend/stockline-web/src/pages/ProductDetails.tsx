import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { productApi } from '../api/productApi';
import { Trash, PlusCircle, ClipboardList, X } from 'lucide-react';

type ModalActionType = 'DELETE' | 'SUPPLY' | 'INVENTORY' | null;

export const ProductDetails = () => {
  const { reference } = useParams<{ reference: string }>();
  const navigate = useNavigate();

  const [movements, setMovements] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const [activeModal, setActiveModal] = useState<ModalActionType>(null);
  const [movementQuantity, setMovementQuantity] = useState<number>(1);

  // 🌟 Fonction pour envoyer le message au Toaster de App.tsx
  const triggerToast = (message: string) => {
    const event = new CustomEvent('show-toast', { detail: { message } });
    window.dispatchEvent(event);
  };

  const fetchMovements = async (targetReference: string, pageNumber: number, isReset: boolean = false) => {
    try {
      const data = await productApi.getProductMovements(targetReference, pageNumber);
      if (isReset) setMovements(data);
      else setMovements((prev) => [...prev, ...data]);
      setHasMore(data.length === 20);
    } catch (error) {
      console.error("Erreur mouvements:", error);
    }
  };

  useEffect(() => {
    if (reference) {
      setPage(1);
      fetchMovements(reference, 1, true);
    }
  }, [reference]);

  const handleLoadMore = () => {
    if (!reference) return;
    const nextPage = page + 1;
    setPage(nextPage);
    fetchMovements(reference, nextPage, false);
  };

  const closeModal = () => {
    setActiveModal(null);
    setMovementQuantity(1);
  };

  const handleConfirmDelete = async () => {
    if (!reference) return;
    try {
      await productApi.deleteProduct(reference);
      closeModal();
      // On passe par le state de la navigation puisque l'on change de page !
      navigate('/', { state: { successMessage: `Fiche produit ${reference} supprimée avec succès.` } });
    } catch (error) {
      console.error("Erreur lors de la suppression :", error);
    }
  };

  const handleConfirmMovement = async (type: 'Supply' | 'Inventory') => {
    if (!reference) return;
    try {
      const payload = [{ reference, quantity: movementQuantity }];
      const movementLabel = type === 'Supply' ? 'Approvisionnement' : 'Inventaire';

      if (type === 'Supply') {
        await productApi.postSupplies(payload);
        triggerToast(`+${movementQuantity} unité(s) ajoutée(s) au stock.`); // 🌟 Toast instantané
      } else {
        await productApi.postInventory(payload);
        triggerToast(`Le stock réel a été fixé à ${movementQuantity} unité(s).`); // 🌟 Toast instantané
      }

      const localNewMovement = {
        eventDate: new Date().toISOString(),
        movementType: movementLabel,
        quantity: movementQuantity
      };

      setMovements((prev) => [...prev, localNewMovement]);
      closeModal();
    } catch (error) {
      console.error("Erreur lors du mouvement de stock :", error);
    }
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif' }}>
      {activeModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
          backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000
        }}>
          <dialog open style={{ padding: '25px', borderRadius: '8px', border: 'none', maxWidth: '450px', width: '100%', boxShadow: '0 4px 15px rgba(0,0,0,0.2)', position: 'relative' }}>
            <X style={{ position: 'absolute', top: '15px', right: '15px', cursor: 'pointer', color: '#666' }} onClick={closeModal} />
            <h3 style={{ marginTop: 0, borderBottom: '1px solid #eee', paddingBottom: '10px' }}>Action sur l'EAN : {reference}</h3>

            {activeModal === 'DELETE' && (
              <div>
                <p>Êtes-vous sûr de vouloir supprimer définitivement ce produit ?</p>
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '20px' }}>
                  <button onClick={closeModal} style={{ padding: '8px 15px' }}>Annuler</button>
                  <button onClick={handleConfirmDelete} style={{ padding: '8px 15px', backgroundColor: '#d93025', color: 'white', border: 'none', borderRadius: '4px' }}>Confirmer</button>
                </div>
              </div>
            )}

            {activeModal === 'SUPPLY' && (
              <div>
                <p>Indiquez la quantité à ajouter au stock.</p>
                <input type="number" min={1} value={movementQuantity} onChange={(e) => setMovementQuantity(parseInt(e.target.value) || 1)} style={{ padding: '8px', width: '100px' }} />
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '20px' }}>
                  <button onClick={closeModal} style={{ padding: '8px 15px' }}>Annuler</button>
                  <button onClick={() => handleConfirmMovement('Supply')} style={{ padding: '8px 15px', backgroundColor: 'green', color: 'white', border: 'none', borderRadius: '4px' }}>Valider l'entrée</button>
                </div>
              </div>
            )}

            {activeModal === 'INVENTORY' && (
              <div>
                <p>Saisissez la quantité réelle constatée en rayon.</p>
                <input type="number" min={0} value={movementQuantity} onChange={(e) => setMovementQuantity(parseInt(e.target.value) || 0)} style={{ padding: '8px', width: '100px' }} />
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '20px' }}>
                  <button onClick={closeModal} style={{ padding: '8px 15px' }}>Annuler</button>
                  <button onClick={() => handleConfirmMovement('Inventory')} style={{ padding: '8px 15px', backgroundColor: 'blue', color: 'white', border: 'none', borderRadius: '4px' }}>Enregistrer</button>
                </div>
              </div>
            )}
          </dialog>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <Link to="/" style={{ textDecoration: 'none', color: '#666', fontWeight: 'bold' }}>⬅️ Retour au catalogue</Link>
        <div style={{ display: 'flex', gap: '15px' }}>
          <button onClick={() => setActiveModal('SUPPLY')} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px', backgroundColor: 'green', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}><PlusCircle size={16} /> Réapprovisionner</button>
          <button onClick={() => setActiveModal('INVENTORY')} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px', backgroundColor: 'blue', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}><ClipboardList size={16} /> Corriger stock</button>
          <button onClick={() => setActiveModal('DELETE')} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px', backgroundColor: '#d93025', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}><Trash size={16} /> Supprimer la fiche</button>
        </div>
      </div>

      <h2>📊 Historique des mouvements pour l'EAN : <code>{reference}</code></h2>

      <table border={1} cellPadding={10} style={{ width: '100%', borderCollapse: 'collapse', marginTop: '20px', textAlign: 'left' }}>
        <thead>
          <tr style={{ backgroundColor: '#f2f2f2' }}><th>Date de l'événement</th><th>Type de Mouvement</th><th>Quantité</th></tr>
        </thead>
        <tbody>
          {movements.length === 0 ? (
            <tr><td colSpan={3} style={{ textAlign: 'center' }}>Aucun mouvement enregistré.</td></tr>
          ) : (
            movements.toReversed().map((m, index) => (
              <tr key={index}>
                <td>{new Date(m.eventDate).toLocaleDateString()}</td>
                <td style={{ color: m.movementType === 'Approvisionnement' ? 'green' : 'blue', fontWeight: 'bold' }}>{m.movementType}</td>
                <td>{m.quantity}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      {hasMore && <button onClick={handleLoadMore} style={{ marginTop: '20px', padding: '10px 20px' }}>🔄 Charger la suite</button>}
    </div>
  );
};
