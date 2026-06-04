import { useEffect, useState } from 'react';
import { productApi, type ProductDto, type ProductSearchCriteria } from '../api/productApi';
import { Link } from 'react-router-dom';
import { Trash, PlusCircle, ClipboardList, X, Plus, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';

type ModalActionType = 'DELETE' | 'SUPPLY' | 'INVENTORY' | 'CREATE' | null;
type SortField = 'reference' | 'name' | 'priceInclTax' | 'currentStock' | 'productType' | null;
type SortOrder = 'asc' | 'desc';

interface CreateProductForm {
  reference: string;
  name: string;
  isFood: boolean;
  priceExclTax: number;
  expiryDate: string;
  foodDestination: number;
  packagingCondition: number;
  initialQuantity: number;
}

export const ProductCatalog = () => {
  const [products, setProducts] = useState<ProductDto[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const [activeModal, setActiveModal] = useState<ModalActionType>(null);
  const [selectedProduct, setSelectedProduct] = useState<ProductDto | null>(null);
  const [movementQuantity, setMovementQuantity] = useState<number>(1);

  // 🌟 États pour le tri global
  const [sortField, setSortField] = useState<SortField>(null);
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');

  const [createForm, setCreateForm] = useState<CreateProductForm>({
    reference: '', name: '', isFood: false, priceExclTax: 0,
    expiryDate: '', foodDestination: 0, packagingCondition: 0, initialQuantity: 0,
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [productType, setProductType] = useState('');
  const [outOfStockOnly, setOutOfStockOnly] = useState(false);
  const [onlySellable, setOnlySellable] = useState(false);

  const triggerToast = (message: string) => {
    const event = new CustomEvent('show-toast', { detail: { message } });
    window.dispatchEvent(event);
  };

  const isCreateFormValid = () => {
    const { reference, name, priceExclTax, isFood, expiryDate } = createForm;
    const hasRefAndName = reference.trim().length === 13 && !isNaN(Number(reference)) && name.trim().length > 0;
    const isPriceValid = priceExclTax >= 0.01;

    if (isFood && (!expiryDate || new Date(expiryDate).getTime() < Date.now())) {
      return false;
    }
    return hasRefAndName && isPriceValid;
  };

  const fetchCreateProduct = async (payload: any) => {
    try {
      await productApi.createProduct(payload);
      return true;
    } catch (error) {
      console.error("Erreur lors de la création du produit :", error);
      return false;
    }
  };

  const fetchDeleteProduct = async (reference: string) => {
    try {
      await productApi.deleteProduct(reference);
      return true;
    } catch (error) {
      console.error("Erreur catalogue:", error);
      return false;
    }
  };

  const fetchProducts = async (pageNumber: number, currentSearch: string, currentType: string, currentStockOnly: boolean, currentSellableOnly: boolean = false, isReset: boolean = false) => {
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
        setProducts((prev) => {
          const combined = [...prev, ...data];
          return combined.filter((product, index, self) =>
            index === self.findIndex((p) => p.reference === product.reference)
          );
        });
      }
      setHasMore(data.length === 20);
    } catch (error) {
      console.error("Erreur catalogue:", error);
    }
  };

  useEffect(() => {
    fetchProducts(1, '', '', false, false, true);
  }, []);

  // Handlers de filtres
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

  // 🌟 Rendu de l'icône de tri à côté des titres de colonnes
  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) return <ArrowUpDown size={14} style={{ marginLeft: '6px', color: '#aaa' }} />;
    return sortOrder === 'asc'
      ? <ArrowUp size={14} style={{ marginLeft: '6px', color: '#333' }} />
      : <ArrowDown size={14} style={{ marginLeft: '6px', color: '#333' }} />;
  };

  // 🌟 Application logique du tri sur le tableau final affiché
  const sortedProducts = [...products].sort((a, b) => {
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

  const closeModal = () => {
    setActiveModal(null);
    setSelectedProduct(null);
    setMovementQuantity(1);
    setCreateForm({
      reference: '', name: '', isFood: false, priceExclTax: 0,
      expiryDate: '', foodDestination: 0, packagingCondition: 0, initialQuantity: 0
    });
  };

  const handleConfirmDelete = async () => {
    if (!selectedProduct) return;
    const success = await fetchDeleteProduct(selectedProduct.reference);
    if (success) {
      const index = products.findIndex(product => product.reference === selectedProduct.reference);
      setProducts([...products.slice(0, index), ...products.slice(index + 1)]);
      triggerToast(`Le produit "${selectedProduct.name}" a bien été supprimé.`);
      closeModal();
    }
  };

  const handleConfirmCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isCreateFormValid()) return;

    const payload = {
      reference: createForm.reference,
      name: createForm.name,
      isFood: createForm.isFood,
      priceExclTax: createForm.priceExclTax,
      initialQuantity: createForm.initialQuantity,
      expiryDate: createForm.isFood && createForm.expiryDate ? createForm.expiryDate : null,
      foodDestination: createForm.isFood ? createForm.foodDestination : null,
      packagingCondition: !createForm.isFood ? createForm.packagingCondition : null,
    };

    const newProductCreated = await fetchCreateProduct(payload);
    if (newProductCreated) {
      setPage(1);
      await fetchProducts(1, searchTerm, productType, outOfStockOnly, onlySellable, true);
      triggerToast(`Le produit "${createForm.name}" a été ajouté au catalogue !`);
      closeModal();
    }
  };

  const handleConfirmMovement = async (type: 'Supply' | 'Inventory') => {
    if (!selectedProduct) return;
    try {
      const payload = [{ reference: selectedProduct.reference, quantity: movementQuantity }];

      if (type === 'Supply') {
        await productApi.postSupplies(payload);
        const index = products.findIndex(p => p.reference === selectedProduct.reference);
        setProducts([
          ...products.slice(0, index),
          { ...selectedProduct, currentStock: selectedProduct.currentStock + movementQuantity },
          ...products.slice(index + 1)
        ]);
        triggerToast(`+${movementQuantity} unité(s) ajoutée(s) à ${selectedProduct.name}.`);
      } else {
        await productApi.postInventory(payload);
        const index = products.findIndex(p => p.reference === selectedProduct.reference);
        setProducts([
          ...products.slice(0, index),
          { ...selectedProduct, currentStock: movementQuantity },
          ...products.slice(index + 1)
        ]);
        triggerToast(`Le stock de "${selectedProduct.name}" a été ajusté à ${movementQuantity}.`);
      }
      closeModal();
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif' }}>
      {/* Modales */}
      {activeModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
          backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000
        }}>
          <dialog open style={{
            padding: '25px', borderRadius: '8px', border: 'none', maxWidth: '500px', width: '100%',
            boxShadow: '0 4px 15px rgba(0,0,0,0.2)', position: 'relative'
          }}>
            <X style={{ position: 'absolute', top: '15px', right: '15px', cursor: 'pointer', color: '#666' }} onClick={closeModal} />
            <h3 style={{ marginTop: 0, borderBottom: '1px solid #eee', paddingBottom: '10px' }}>
              {activeModal === 'CREATE' ? '✨ Ajouter un nouveau produit au catalogue' : `${selectedProduct?.name}`}
            </h3>

            {activeModal === 'CREATE' && (
              <form onSubmit={handleConfirmCreate} style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '15px' }}>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>Code EAN / Référence *</label>
                    <input type="text" required value={createForm.reference} onChange={(e) => setCreateForm({ ...createForm, reference: e.target.value })} style={{ width: '100%', padding: '6px', boxSizing: 'border-box' }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>Nom de l'article *</label>
                    <input type="text" required value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} style={{ width: '100%', padding: '6px', boxSizing: 'border-box' }} />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>Prix HT (€) *</label>
                    <input type="number" step="0.01" min="0.01" required value={createForm.priceExclTax || ''} onChange={(e) => setCreateForm({ ...createForm, priceExclTax: parseFloat(e.target.value) || 0 })} style={{ width: '100%', padding: '6px', boxSizing: 'border-box' }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>Stock Initial</label>
                    <input type="number" min="0" value={createForm.initialQuantity} onChange={(e) => setCreateForm({ ...createForm, initialQuantity: parseInt(e.target.value) || 0 })} style={{ width: '100%', padding: '6px', boxSizing: 'border-box' }} />
                  </div>
                </div>
                <div style={{ margin: '5px 0' }}>
                  <label style={{ fontWeight: 'bold', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <input type="checkbox" checked={createForm.isFood} onChange={(e) => setCreateForm({ ...createForm, isFood: e.target.checked })} />
                    Il s'agit d'un produit alimentaire
                  </label>
                </div>
                {createForm.isFood ? (
                  <div style={{ backgroundColor: '#f9f9f9', padding: '12px', borderRadius: '6px', border: '1px solid #e0e0e0' }}>
                    <label style={{ display: 'block', fontSize: '12px', marginBottom: '4px' }}>Date limite de consommation *</label>
                    <input type="date" required value={createForm.expiryDate} onChange={(e) => setCreateForm({ ...createForm, expiryDate: e.target.value })} style={{ padding: '5px', marginBottom: '10px', width: '100%', boxSizing: 'border-box' }} />
                    <label style={{ display: 'block', fontSize: '12px', marginBottom: '4px' }}>Destination de consommation</label>
                    <select value={createForm.foodDestination} onChange={(e) => setCreateForm({ ...createForm, foodDestination: parseInt(e.target.value) })} style={{ width: '100%', padding: '6px' }}>
                      <option value={0}>A emporter</option>
                      <option value={1}>Sur place</option>
                      <option value={2}>Les deux</option>
                    </select>
                  </div>
                ) : (
                  <div style={{ backgroundColor: '#f9f9f9', padding: '12px', borderRadius: '6px', border: '1px solid #e0e0e0' }}>
                    <label style={{ display: 'block', fontSize: '12px', marginBottom: '4px' }}>État du packaging</label>
                    <select value={createForm.packagingCondition} onChange={(e) => setCreateForm({ ...createForm, packagingCondition: parseInt(e.target.value) })} style={{ width: '100%', padding: '6px' }}>
                      <option value={0}>Neuf</option>
                      <option value={1}>Reconditionné</option>
                      <option value={2}>Invendable</option>
                    </select>
                  </div>
                )}
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '15px' }}>
                  <button type="button" onClick={closeModal} style={{ padding: '8px 15px', cursor: 'pointer' }}>Annuler</button>
                  <button type="submit" disabled={!isCreateFormValid()} style={{ padding: '8px 15px', backgroundColor: isCreateFormValid() ? '#2ec4b6' : '#cccccc', color: 'white', border: 'none', borderRadius: '4px', cursor: isCreateFormValid() ? 'pointer' : 'not-allowed' }}>Créer l'article</button>
                </div>
              </form>
            )}

            {activeModal === 'DELETE' && (
              <div>
                <p>Êtes-vous sûr de vouloir supprimer définitivement ce produit ?</p>
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '20px' }}>
                  <button onClick={closeModal} style={{ padding: '8px 15px', cursor: 'pointer' }}>Annuler</button>
                  <button onClick={handleConfirmDelete} style={{ padding: '8px 15px', backgroundColor: '#d93025', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Confirmer la suppression</button>
                </div>
              </div>
            )}

            {activeModal === 'SUPPLY' && (
              <div>
                <p>Indiquez la quantité reçue (Stock actuel : {selectedProduct?.currentStock}).</p>
                <input type="number" min={1} value={movementQuantity} onChange={(e) => setMovementQuantity(parseInt(e.target.value) || 1)} style={{ padding: '8px', width: '100px' }} />
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '20px' }}>
                  <button onClick={closeModal} style={{ padding: '8px 15px', cursor: 'pointer' }}>Annuler</button>
                  <button onClick={() => handleConfirmMovement('Supply')} style={{ padding: '8px 15px', backgroundColor: 'green', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Valider l'entrée</button>
                </div>
              </div>
            )}

            {activeModal === 'INVENTORY' && (
              <div>
                <p>Saisissez la quantité réelle constatée en magasin.</p>
                <input type="number" min={0} value={movementQuantity} onChange={(e) => setMovementQuantity(parseInt(e.target.value) || 0)} style={{ padding: '8px', width: '100px' }} />
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '20px' }}>
                  <button onClick={closeModal} style={{ padding: '8px 15px', cursor: 'pointer' }}>Annuler</button>
                  <button onClick={() => handleConfirmMovement('Inventory')} style={{ padding: '8px 15px', backgroundColor: 'blue', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Enregistrer l'inventaire</button>
                </div>
              </div>
            )}
          </dialog>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '2px solid #f2f2f2', paddingBottom: '15px' }}>
        <h2 style={{ margin: 0, color: '#333' }}>📦 Catalogue des Produits</h2>
        <button onClick={() => setActiveModal('CREATE')} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 18px', backgroundColor: '#2ec4b6', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}><Plus size={18} /> Ajouter un produit</button>
      </div>

      <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '15px', marginBottom: '20px', alignItems: 'center' }}>
        <input type="text" placeholder="Rechercher par nom ou EAN..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} style={{ padding: '8px', width: '250px' }} />
        <button type="submit" style={{ padding: '8px 15px' }}>Rechercher</button>
        <select value={productType} onChange={(e) => handleTypeChange(e.target.value)} style={{ padding: '8px' }}>
          <option value="">Tous les types spécifiques</option>
          <option value="TakeAway">A emporter</option>
          <option value="DineIn">Sur place</option>
          <option value="Both">Les deux</option>
          <option value="New">New</option>
          <option value="Refurbished">Reconditionné</option>
          <option value="Unsellable">Invendable</option>
        </select>
        <label style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><input type="checkbox" checked={outOfStockOnly} onChange={(e) => handleStockToggle(e.target.checked)} /> Rupture de stock uniquement</label>
        <label style={{ display: 'flex', alignItems: 'center', gap: '5px', marginLeft: '10px' }}>
          <input type="checkbox" checked={onlySellable} onChange={(e) => handleSellableToggle(e.target.checked)} />
          Produits vendables uniquement
        </label>
      </form>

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
            <th style={{ textAlign: 'center' }}>Actions de Stock</th>
          </tr>
        </thead>
        <tbody>
          {sortedProducts.map((p) => (
            <tr key={p.reference} style={{ backgroundColor: p.currentStock <= 0 ? '#ffe6e6' : 'transparent' }}>
              <td><Link to={`/products/${p.reference}`}><code>{p.reference}</code></Link></td>
              <td><Link to={`/products/${p.reference}`}><strong>{p.name}</strong></Link></td>
              <td>{p.priceInclTax.toFixed(2)} €</td>
              <td>{p.currentStock}</td>
              <td>{p.productType === "NonFoodProduct" ? "Article" : "Alimentaire"}</td>
              <td>
                {/* 🌟 Remise en conformité de l'affichage détaillé calqué sur la Grid */}
                {p.expiryDate && (
                  <ul style={{ paddingLeft: '1rem', margin: 0 }}>
                    <li>{p.foodDestination}</li>
                    <li>⌛ Expire le: {new Date(p.expiryDate).toLocaleDateString()}</li>
                  </ul>
                )}
                {p.condition && `🔧 État: ${p.condition}`}
              </td>
              <td>
                <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                  <PlusCircle style={{ cursor: 'pointer', color: 'green' }} onClick={() => { setSelectedProduct(p); setActiveModal('SUPPLY'); }} />
                  <ClipboardList style={{ cursor: 'pointer', color: 'blue' }} onClick={() => { setSelectedProduct(p); setActiveModal('INVENTORY'); setMovementQuantity(p.currentStock); }} />
                  <Trash style={{ cursor: 'pointer', color: '#d93025' }} onClick={() => { setSelectedProduct(p); setActiveModal('DELETE'); }} />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {hasMore && <button onClick={handleLoadMore} style={{ marginTop: '20px', padding: '10px 20px' }}>🔄 Charger la suite</button>}
    </div>
  );
};
