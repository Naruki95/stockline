import { useEffect, useState } from 'react';
import { productApi, type ProductDto, type ProductSearchCriteria } from '../api/productApi';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle, Filter } from 'lucide-react';

export const SuppliesEntry = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState<ProductDto[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  // L'état qui stocke les quantités saisies par référence {[reference]: quantité}
  const [quantitiesToSupply, setQuantitiesToSupply] = useState<Record<string, number>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 🌟 Nouvel état pour le filtre de relecture locale
  const [showSuppliedOnly, setShowSuppliedOnly] = useState(false);

  // États pour les filtres de recherche (API)
  const [searchTerm, setSearchTerm] = useState('');
  const [productType, setProductType] = useState('');
  const [outOfStockOnly, setOutOfStockOnly] = useState(false);

  // 1. Fonction de chargement des produits
  const fetchProducts = async (
    pageNumber: number,
    currentSearch: string,
    currentType: string,
    currentStockOnly: boolean,
    isReset: boolean = false
  ) => {
    const criteria: ProductSearchCriteria = {
      searchTerm: currentSearch || undefined,
      productType: currentType || undefined,
      outOfStockOnly: currentStockOnly || undefined
    };

    try {
      const data = await productApi.getProducts(criteria, pageNumber);
      if (isReset) {
        setProducts(data);
      } else {
        setProducts((prev) => [...prev, ...data]);
      }
      setHasMore(data.length === 20);
    } catch (error) {
      console.error("Erreur chargement approvisionnements:", error);
    }
  };

  // 2. Chargement initial
  useEffect(() => {
    fetchProducts(1, '', '', false, true);
  }, []);

  // 3. Gestionnaires des filtres API
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchProducts(1, searchTerm, productType, outOfStockOnly, true);
  };

  const handleTypeChange = (newType: string) => {
    setProductType(newType);
    setPage(1);
    fetchProducts(1, searchTerm, newType, outOfStockOnly, true);
  };

  const handleStockToggle = (checked: boolean) => {
    setOutOfStockOnly(checked);
    setPage(1);
    fetchProducts(1, searchTerm, productType, checked, true);
  };

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchProducts(nextPage, searchTerm, productType, outOfStockOnly, false);
  };

  // 4. Gestion de la saisie d'un nombre dans la grille
  const handleQuantityChange = (reference: string, value: string) => {
    const qty = parseInt(value);

    setQuantitiesToSupply((prev) => {
      const updated = { ...prev };
      if (isNaN(qty) || qty <= 0) {
        delete updated[reference];
      } else {
        updated[reference] = qty;
      }
      return updated;
    });
  };

  // 5. Envoi global et vérification du Statut HTTP
  const handleGlobalSubmit = async () => {
    const payload = Object.entries(quantitiesToSupply).map(([reference, quantity]) => ({
      reference,
      quantity
    }));

    if (payload.length === 0) return;

    try {
      setIsSubmitting(true);
      console.log("Envoi du panier d'approvisionnement :", payload);

      // 🌟 On récupère directement la réponse HTTP d'Axios pour lire le .status
      const response = await productApi.postSupplies(payload);

      // Axios encapsule la réponse. Si ton service retourne l'objet response directement :
      // On valide si le statut est un succès (200 OK ou 204 No Content par exemple)
      if (response && (response.status === 200 || response.status === 204 || response.status === 201)) {
        setQuantitiesToSupply({});
        navigate('/journal');
      } else {
        alert(`L'API a renvoyé un statut inattendu : ${response?.status}`);
      }
    } catch (error: any) {
      console.error("Erreur envoi global approvisionnements:", error);
      // Optionnel : afficher le statut d'erreur renvoyé par le serveur (ex: 400, 500)
      alert(`Erreur serveur : Statut ${error.response?.status || 'Inconnu'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // 🌟 Filtrage des produits affichés à l'écran :
  // Si "showSuppliedOnly" est activé, on filtre le tableau pour n'avoir que les références présentes dans notre objet de saisie.
  const displayedProducts = showSuppliedOnly
    ? products.filter(p => !!quantitiesToSupply[p.reference])
    : products;

  const totalItemsSelected = Object.keys(quantitiesToSupply).length;

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif' }}>

      {/* EN-TÊTE AVEC LE BOUTON DE VALIDATION DE MASSE */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '2px solid #f2f2f2', paddingBottom: '15px' }}>
        <div>
          <h2 style={{ margin: 0, color: '#333' }}>🚀 Approvisionnement en Masse</h2>
          <p style={{ margin: '5px 0 0 0', color: '#666', fontSize: '14px' }}>
            Saisissez les quantités reçues directement dans les lignes du tableau, puis validez le lot complet.
          </p>
        </div>

        <button
          onClick={handleGlobalSubmit}
          disabled={totalItemsSelected === 0 || isSubmitting}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 24px',
            backgroundColor: totalItemsSelected > 0 ? '#2ec4b6' : '#cccccc',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            fontWeight: 'bold',
            fontSize: '15px',
            cursor: totalItemsSelected > 0 ? 'pointer' : 'not-allowed',
            boxShadow: totalItemsSelected > 0 ? '0 4px 6px rgba(46,196,182,0.2)' : 'none'
          }}
        >
          <CheckCircle size={18} />
          {isSubmitting ? 'Enregistrement...' : `Valider l'acquisition (${totalItemsSelected} produit(s))`}
        </button>
      </div>

      {/* FILTRES DE RECHERCHE + 🌟 NOUVEAU FILTRE DE LISIBILITÉ */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f9f9f9', padding: '15px', borderRadius: '8px', marginBottom: '20px' }}>
        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '15px', alignItems: 'center', flexWrap: 'wrap' }}>
          <input
            type="text"
            placeholder="Rechercher par nom ou EAN..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ padding: '8px', width: '250px' }}
          />
          <button type="submit" style={{ padding: '8px 15px' }}>Rechercher</button>

          <select value={productType} onChange={(e) => handleTypeChange(e.target.value)} style={{ padding: '8px' }}>
            <option value="">Tous les types spécifiques</option>
            <optgroup label="Alimentaire (Destination)">
              <option value="TakeAway">A emporter</option>
              <option value="DineIn">Sur place</option>
              <option value="Both">Les deux</option>
            </optgroup>
            <optgroup label="Non-Alimentaire (Condition)">
              <option value="New">New</option>
              <option value="Refurbished">Reconditionné</option>
              <option value="Unsellable">Invendable</option>
            </optgroup>
          </select>

          <label style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '14px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={outOfStockOnly}
              onChange={(e) => handleStockToggle(e.target.checked)}
            />
            Rupture de stock uniquement
          </label>
        </form>

        {/* 🌟 LE NOUVEAU FILTRE DE RELECTURE LOCALE */}
        <label style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '8px 12px',
          backgroundColor: showSuppliedOnly ? '#e6f9f7' : '#fff',
          border: showSuppliedOnly ? '1px solid #2ec4b6' : '1px solid #ccc',
          borderRadius: '6px',
          fontWeight: 'bold',
          fontSize: '13px',
          color: showSuppliedOnly ? '#0e746a' : '#333',
          cursor: 'pointer',
          userSelect: 'none',
          boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
        }}>
          <input
            type="checkbox"
            checked={showSuppliedOnly}
            onChange={(e) => setShowSuppliedOnly(e.target.checked)}
            style={{ cursor: 'pointer' }}
          />
          <Filter size={14} /> Voir uniquement mes saisies ({totalItemsSelected})
        </label>
      </div>

      {/* TABLEAU DES PRODUITS (Utilise désormais displayedProducts) */}
      <table border={1} cellPadding={10} style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
        <thead>
          <tr style={{ backgroundColor: '#f2f2f2' }}>
            <th>EAN</th>
            <th>Nom</th>
            <th>Prix TTC</th>
            <th>Stock Actuel</th>
            <th>Type Catégorie</th>
            <th>Détails Spécifiques</th>
            <th style={{ width: '180px', textAlign: 'center', backgroundColor: '#eefcfb' }}>Quantité Reçue</th>
          </tr>
        </thead>
        <tbody>
          {displayedProducts.length === 0 ? (
            <tr>
              <td colSpan={7} style={{ textAlign: 'center', padding: '30px', color: '#666' }}>
                {showSuppliedOnly ? "Aucun produit n'a de quantité saisie pour le moment." : "Aucun produit trouvé."}
              </td>
            </tr>
          ) : (
            displayedProducts.map((p) => {
              const currentInputValue = quantitiesToSupply[p.reference] || '';
              const isRowHighlighted = !!quantitiesToSupply[p.reference];

              return (
                <tr
                  key={p.reference}
                  style={{
                    backgroundColor: isRowHighlighted ? '#e6f9f7' : (p.currentStock <= 0 ? '#ffe6e6' : 'transparent'),
                    borderLeft: isRowHighlighted ? '4px solid #2ec4b6' : 'none'
                  }}
                >
                  <td>
                    <Link to={`/products/${p.reference}`}>
                      <code style={{ textDecoration: 'underline', cursor: 'pointer' }}>{p.reference}</code>
                    </Link>
                  </td>
                  <td>
                    <strong style={{ color: '#333' }}>{p.name}</strong>
                  </td>
                  <td>{p.priceInclTax.toFixed(2)} €</td>
                  <td>{p.currentStock}</td>
                  <td>{p.productType === "NonFoodProduct" ? "Article" : "Alimentaire"}</td>
                  <td>
                    {p.expiryDate &&
                      <ul style={{ paddingLeft: '1rem', margin: 0 }}>
                        <li>{p.foodDestination}</li>
                        <li>⌛ Expire le: {new Date(p.expiryDate).toLocaleDateString()}</li>
                      </ul>
                    }
                    {p.condition && `🔧 État: ${p.condition}`}
                  </td>

                  <td style={{ textAlign: 'center', backgroundColor: isRowHighlighted ? '#e6f9f7' : '#fcfdfd' }}>
                    <input
                      type="number"
                      min="1"
                      placeholder="+"
                      value={currentInputValue}
                      onChange={(e) => handleQuantityChange(p.reference, e.target.value)}
                      style={{
                        padding: '8px',
                        width: '90px',
                        textAlign: 'center',
                        borderRadius: '4px',
                        border: isRowHighlighted ? '2px solid #2ec4b6' : '1px solid #ccc',
                        fontWeight: isRowHighlighted ? 'bold' : 'normal',
                        fontSize: '14px'
                      }}
                    />
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>

      {/* On cache la pagination si l'utilisateur est en train de relire ses saisies uniquement */}
      {hasMore && !showSuppliedOnly && (
        <button onClick={handleLoadMore} style={{ marginTop: '20px', padding: '10px 20px', cursor: 'pointer' }}>
          🔄 Charger les 20 produits suivants
        </button>
      )}
    </div>
  );
};
