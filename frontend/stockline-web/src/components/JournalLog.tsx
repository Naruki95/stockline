import { useEffect, useState } from 'react';
import { productApi, type JournalLogDto } from '../api/productApi';

export const JournalLog = () => {
  const [logs, setLogs] = useState<JournalLogDto[]>([]);
  const [page, setPage] = useState<number>(1);
  const [movementType, setMovementType] = useState<string>('');
  const [hasMore, setHasMore] = useState<boolean>(true);

  // Charger la page initiale ou réinitialiser si le filtre change
  useEffect(() => {
    loadLogs(1, true);
  }, [movementType]);

  const loadLogs = async (pageNumber: number, isNewFilter: boolean = false) => {
    try {
      const data = await productApi.getJournalLog(pageNumber, movementType || undefined);

      if (isNewFilter) {
        setLogs(data);
        setPage(1);
      } else {
        setLogs((prev) => [...prev, ...data]); // On ajoute les 20 suivants à la suite
      }

      // Si l'API renvoie moins de 20 éléments, c'est qu'il n'y a plus rien à charger
      if (data.length < 20) {
        setHasMore(false);
      } else {
        setHasMore(true);
      }
    } catch (error) {
      console.error("Erreur lors du chargement du journal", error);
    }
  };

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    loadLogs(nextPage, false); // On charge la page suivante (ex: page=2)
  };

  return (
    <div>
      {/* Sélecteur de filtre */}
      <select value={movementType} onChange={(e) => setMovementType(e.target.value)}>
        <option value="">Tous les mouvements</option>
        <option value="Supply">Supply</option>
        <option value="Sale">Sale</option>
        <option value="Inventory">Inventory</option>
      </select>

      {/* Tableau des logs */}
      <ul>
        {logs.map((log, index) => (
          <li key={index}>{log.eventDate} - {log.productName} ({log.movementType}: {log.quantity})</li>
        ))}
      </ul>

      {/* Bouton pour loader les 20 éléments suivants */}
      {hasMore && (
        <button onClick={handleLoadMore}>Charger les 20 suivants</button>
      )}
    </div>
  );
};
