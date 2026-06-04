import { useEffect, useState } from 'react';
import { productApi, type ProductDto, type ProductSearchCriteria } from '../api/productApi';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle, Filter, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';

interface StockGridEntryProps {
  mode: 'SUPPLY' | 'INVENTORY';
}

type SortField = 'reference' | 'name' | 'priceInclTax' | 'currentStock' | 'productType' | null;
type SortOrder = 'asc' | 'desc';

export const StockGridEntry = ({ mode }: StockGridEntryProps) => {
  const navigate = useNavigate();
  const [products, setProducts] = useState<ProductDto[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  // État de saisie : {[reference]: quantité}
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showModifiedOnly, setShowModifiedOnly] = useState(false);

  // États pour les filtres de recherche
  const [searchTerm, setSearchTerm] = useState('');
  const [productType, setProductType] = useState('');
  const [outOfStockOnly, setOutOfStockOnly] = useState(false);
  const [onlySellable, setOnlySellable] = useState(false);

  // 🌟 États pour le tri global
  const [sortField, setSortField] = useState<SortField>(null);
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');

  // 🌟 Configuration dynamique selon le mode
  const isSupply = mode === 'SUPPLY';
  const themeColor = isSupply ? '#2ec4b6' : '#3a86ff'; // Vert-turquoise pour Supply, Bleu pour Inventory
  const bgHighlight = isSupply ? '#e6f9f7' : '#e8f1ff';
  const textHighlight = isSupply ? '#0e746a' : '#1d3557';

  const pageTitle = isSupply ? "🚀 Approvisionnement en Masse" : "📋 Ajustement d'Inventaire Global";
  const pageSubtitle = isSupply
    ? "Saisissez les quantités reçues directement dans les lignes, puis validez le lot complet."
    : "Saisissez le stock réel constaté en magasin. Le système ajustera automatiquement les écarts.";
  const inputPlaceholder = isSupply ? "+" : "=";
  const columnHeader = isSupply ? "Quantité Reçue" : "Quantité Réelle";

  // 1. Chargement des produits
  const fetchProducts = async (
    pageNumber: number,
    currentSearch: string,
    currentType: string,
    currentStockOnly: boolean,
    currentSellableOnly: boolean = false,
    isReset: boolean = false
  ) => {
    const criteria: ProductSearchCriteria = {
      searchTerm: currentSearch || undefined,
      productType: currentType || undefined,
      outOfStockOnly: currentStockOnly || undefined,
      onlySellable: currentSellableOnly || undefined
    };

    try {
      const data = await productApi.getProducts(criteria, pageNumber);
      if (isReset) {
        setProducts(data);
      } else {
        // Sécurité anti-doublons lors de la fusion
        setProducts((prev) => {
          const combined = [...prev, ...data];
          return combined.filter((product, index, self) =>
            index === self.findIndex((p) => p.reference === product.reference)
          );
        });
      }
      setHasMore(data.length === 20);
    } catch (error) {
      console.error(`Erreur chargement des produits (${mode}):`, error);
    }
  };

  // Réinitialiser la page et les saisies si le mode change à la volée
  useEffect(() => {
    setQuantities({});
    setShowModifiedOnly(false);
    setOnlySellable(false);
    setSortField(null); // Reset du tri
    setPage(1);
    fetchProducts(1, '', '', false, false, true);
  }, [mode]);

  // Handlers des filtres
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchProducts(1, searchTerm, productType, outOfStockOnly, onlySellable, true);
  };

  const handleTypeChange = (newType: string) => {
    setProductType(newType);
    setPage(1);
    fetchProducts(1, searchTerm, newType, outOfStockOnly, onlySellable, true);
  };

  const handleStockToggle = (checked: boolean) => {
    setOutOfStockOnly(checked);
    setPage(1);
    fetchProducts(1, searchTerm, productType, checked, onlySellable, true);
  };

  const handleSellableToggle = (checked: boolean) => {
    setOnlySellable(checked);
    setPage(1);
    fetchProducts(1, searchTerm, productType, outOfStockOnly, checked, true);
  };

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchProducts(nextPage, searchTerm, productType, outOfStockOnly, onlySellable, false);
  };

  // 🌟 Gestionnaire du clic de Tri des colonnes
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  // 🌟 Rendu de l'icône de tri
  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) return <ArrowUpDown size={14} style={{ marginLeft: '6px', color: '#aaa' }} />;
    return sortOrder === 'asc'
      ? <ArrowUp size={14} style={{ marginLeft: '6px', color: '#333' }} />
      : <ArrowDown size={14} style={{ marginLeft: '6px', color: '#333' }} />;
  };

  const handleQuantityChange = (reference: string, value: string) => {
    const qty = parseInt(value);

    setQuantities((prev) => {
      const updated = { ...prev };
      const minValid = isSupply ? 1 : 0;

      if (isNaN(qty) || qty < minValid) {
        delete updated[reference];
      } else {
        updated[reference] = qty;
      }
      return updated;
    });
  };

  // 2. Soumission globale dynamique à l'API
  const handleGlobalSubmit = async () => {
    const payload = Object.entries(quantities).map(([reference, quantity]) => ({
      reference,
      quantity
    }));

    if (payload.length === 0) return;

    try {
      setIsSubmitting(true);

      const response = isSupply
        ? await productApi.postSupplies(payload)
        : await productApi.postInventory(payload);

      if (response && (response.status === 200 || response.status === 204 || response.status === 201)) {
        setQuantities({});
        const successText = mode === 'SUPPLY'
          ? "L'approvisionnement global a bien été enregistré !"
          : "L'ajustement d'inventaire a bien été appliqué !";

        navigate('/journal', { state: { successMessage: successText } });
      } else {
        alert(`L'API a renvoyé un statut inattendu : ${response?.status}`);
      }
    } catch (error: any) {
      console.error(`Erreur lors de la soumission (${mode}):`, error);
      alert(`Erreur serveur : Statut ${error.response?.status || 'Inconnu'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filtrage intermédiaire (mes saisies uniquement)
  const filteredProducts = showModifiedOnly
    ? products.filter(p => quantities[p.reference] !== undefined)
    : products;

  // 🌟 Application logique du tri sur le tableau filtré final
  const sortedAndDisplayedProducts = [...filteredProducts].sort((a, b) => {
    if (!sortField) return 0;

    let valA = a[sortField];
    let valB = b[sortField];

    if (typeof valA === 'string' && typeof valB === 'string') {
      return sortOrder === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
    }

    if (typeof valA === 'number' && typeof valB === 'number') {
      return sortOrder === 'asc' ? valA - valB : valB - valA;
    }

    return 0;
  });

  const totalItemsSelected = Object.keys(quantities).length;

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif' }}>

      {/* EN-TÊTE DYNAMIQUE */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '2px solid #f2f2f2', paddingBottom: '15px' }}>
        <div>
          <h2 style={{ margin: 0, color: '#333' }}>{pageTitle}</h2>
          <p style={{ margin: '5px 0 0 0', color: '#666', fontSize: '14px' }}>{pageSubtitle}</p>
        </div>

        <button
          onClick={handleGlobalSubmit}
          disabled={totalItemsSelected === 0 || isSubmitting}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 24px',
            backgroundColor: totalItemsSelected > 0 ? themeColor : '#cccccc',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            fontWeight: 'bold',
            fontSize: '15px',
            cursor: totalItemsSelected > 0 ? 'pointer' : 'not-allowed',
            boxShadow: totalItemsSelected > 0 ? `0 4px 6px ${themeColor}33` : 'none',
            transition: 'background-color 0.2s'
          }}
        >
          <CheckCircle size={18} />
          {isSubmitting ? 'Enregistrement...' : `Valider la saisie (${totalItemsSelected} produit(s))`}
        </button>
      </div>

      {/* FILTRES BAR */}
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
            <input type="checkbox" checked={outOfStockOnly} onChange={(e) => handleStockToggle(e.target.checked)} />
            Rupture de stock uniquement
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '14px', cursor: 'pointer', marginLeft: '10px' }}>
            <input type="checkbox" checked={onlySellable} onChange={(e) => handleSellableToggle(e.target.checked)} />
            Produits vendables uniquement
          </label>
        </form>

        {/* FILTRE DE LISIBILITÉ DYNAMIQUE */}
        <label style={{
          display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 12px',
          backgroundColor: showModifiedOnly ? bgHighlight : '#fff',
          border: showModifiedOnly ? `1px solid ${themeColor}` : '1px solid #ccc',
          borderRadius: '6px', fontWeight: 'bold', fontSize: '13px', color: showModifiedOnly ? textHighlight : '#333',
          cursor: 'pointer', userSelect: 'none', boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
        }}>
          <input type="checkbox" checked={showModifiedOnly} onChange={(e) => setShowModifiedOnly(e.target.checked)} style={{ cursor: 'pointer' }} />
          <Filter size={14} /> Voir uniquement mes saisies ({totalItemsSelected})
        </label>
      </div>

      {/* TABLEAU */}
      <table border={1} cellPadding={10} style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
        <thead>
          <tr style={{ backgroundColor: '#f2f2f2' }}>
            {/* 🌟 En-têtes cliquables pour le tri avec indicateurs visuels */}
            <th onClick={() => handleSort('reference')} style={{ cursor: 'pointer', userSelect: 'none' }}>EAN {renderSortIcon('reference')}</th>
            <th onClick={() => handleSort('name')} style={{ cursor: 'pointer', userSelect: 'none' }}>Nom {renderSortIcon('name')}</th>
            <th onClick={() => handleSort('priceInclTax')} style={{ cursor: 'pointer', userSelect: 'none' }}>Prix TTC {renderSortIcon('priceInclTax')}</th>
            <th onClick={() => handleSort('currentStock')} style={{ cursor: 'pointer', userSelect: 'none' }}>Stock Actuel {renderSortIcon('currentStock')}</th>
            <th onClick={() => handleSort('productType')} style={{ cursor: 'pointer', userSelect: 'none' }}>Type Catégorie {renderSortIcon('productType')}</th>
            <th>Détails Spécifiques</th>
            <th style={{ width: '180px', textAlign: 'center', backgroundColor: `${themeColor}0d` }}>{columnHeader}</th>
          </tr>
        </thead>
        <tbody>
          {sortedAndDisplayedProducts.length === 0 ? (
            <tr>
              <td colSpan={7} style={{ textAlign: 'center', padding: '30px', color: '#666', fontStyle: 'italic' }}>
                {showModifiedOnly ? "Aucun produit n'a de quantité modifiée pour le moment." : "Aucun produit trouvé."}
              </td>
            </tr>
          ) : (
            sortedAndDisplayedProducts.map((p) => {
              const currentInputValue = quantities[p.reference] !== undefined ? quantities[p.reference] : '';
              const isRowHighlighted = quantities[p.reference] !== undefined;

              return (
                <tr
                  key={p.reference}
                  style={{
                    backgroundColor: isRowHighlighted ? bgHighlight : (p.currentStock <= 0 ? '#ffe6e6' : 'transparent'),
                    borderLeft: isRowHighlighted ? `4px solid ${themeColor}` : 'none'
                  }}
                >
                  <td>
                    <Link to={`/products/${p.reference}`}>
                      <code style={{ textDecoration: 'underline', cursor: 'pointer' }}>{p.reference}</code>
                    </Link>
                  </td>
                  <td><strong style={{ color: '#333' }}>{p.name}</strong></td>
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

                  {/* INPUT QUANTITÉ DYNAMIQUE */}
                  <td style={{ textAlign: 'center', backgroundColor: isRowHighlighted ? bgHighlight : '#fcfdfd' }}>
                    <input
                      type="number"
                      min={isSupply ? "1" : "0"}
                      placeholder={inputPlaceholder}
                      value={currentInputValue}
                      onChange={(e) => handleQuantityChange(p.reference, e.target.value)}
                      style={{
                        padding: '8px', width: '90px', textAlign: 'center', borderRadius: '4px',
                        border: isRowHighlighted ? `2px solid ${themeColor}` : '1px solid #ccc',
                        fontWeight: isRowHighlighted ? 'bold' : 'normal', fontSize: '14px'
                      }}
                    />
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>

      {hasMore && !showModifiedOnly && (
        <button onClick={handleLoadMore} style={{ marginTop: '20px', padding: '10px 20px', cursor: 'pointer' }}>
          🔄 Charger les 20 produits suivants
        </button>
      )}
    </div>
  );
};
