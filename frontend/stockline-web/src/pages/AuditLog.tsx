import { useEffect, useState } from 'react';
import { productApi, type JournalLogDto } from '../api/productApi';
import { Link } from 'react-router-dom';

export const AuditLog = () => {
  const [logs, setLogs] = useState<JournalLogDto[]>([]);
  const [page, setPage] = useState(1);
  const [movementType, setMovementType] = useState('');
  const [hasMore, setHasMore] = useState(true);

  // 1. La fonction centralisée qui charge les données
  const fetchLogs = async (pageNumber: number, typeFilter: string, isReset: boolean = false) => {
    try {
      const data = await productApi.getJournalLog(pageNumber, typeFilter || undefined);
      if (isReset) {
        setLogs(data);
      } else {
        setLogs((prev) => [...prev, ...data]);
      }
      setHasMore(data.length === 20);
    } catch (error) {
      console.error("Erreur journal:", error);
    }
  };

  // 2. Premier chargement à l'arrivée sur la page (uniquement au montage)
  useEffect(() => {
    fetchLogs(1, '', true);
  }, []);

  // 3. Gestion du changement de filtre directement lié à l'événement utilisateur (Pas de useEffect cache !)
  const handleFilterChange = (newType: string) => {
    setMovementType(newType);
    setPage(1); // On reset la page visuellement
    fetchLogs(1, newType, true); // On force le rechargement immédiat de la page 1 avec le nouveau filtre
  };

  // 4. Gestion du bouton "Charger plus"
  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchLogs(nextPage, movementType, false); // On charge la suite sans reset
  };

  return (
    <div style={{ padding: '20px' }}>
      <h2>📜 Journal d'Audit Global des Stocks</h2>

      <div style={{ marginBottom: '20px' }}>
        <label>Filtrer par nature d'action : </label>
        {/* 🌟 On appelle handleFilterChange au lieu de faire juste un setState */}
        <select value={movementType} onChange={(e) => handleFilterChange(e.target.value)} style={{ padding: '8px' }}>
          <option value="">Tous les types</option>
          <option value="Supply">🚀 Réapprovisionnement</option>
          <option value="Sale">📦 Vente</option>
          <option value="Inventory">📋 Inventaire</option>
        </select>
      </div>

      <table border={1} cellPadding={10} style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
        <thead>
          <tr style={{ backgroundColor: '#f2f2f2' }}>
            <th>Date</th>
            <th>Produit</th>
            <th>EAN</th>
            <th>Action</th>
            <th>Quantité impactée</th>
          </tr>
        </thead>
        <tbody>
          {logs.map((log, index) => (
            <tr key={index}>
              <td>{new Date(log.eventDate).toLocaleString()}</td>
              <td>
                <Link to={`/products/${log.referenceEan}`}>
                  <strong style={{ textDecoration: 'underline', cursor: 'pointer' }}>{log.productName}</strong>
                </Link>
              </td>
              <td><code>{log.referenceEan}</code></td>
              <td>
                <span style={{
                  padding: '4px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: 'bold',
                  backgroundColor: log.movementType === 'Supply' ? '#e6f4ea' : log.movementType === 'Sale' ? '#fce8e6' : '#e8f0fe',
                  color: log.movementType === 'Supply' ? 'green' : log.movementType === 'Sale' ? 'red' : 'blue'
                }}>
                  {log.movementType}
                </span>
              </td>
              <td>{log.quantity}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {hasMore && (
        /* 🌟 On utilise la fonction handleLoadMore propre */
        <button onClick={handleLoadMore} style={{ marginTop: '20px', padding: '10px 20px' }}>
          🔄 Charger les 20 lignes d'audit suivantes
        </button>
      )}
    </div>
  );
};
