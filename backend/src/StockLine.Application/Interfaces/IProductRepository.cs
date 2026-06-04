using StockLine.Domain.Entities;
using StockLine.Domain.ValueObjects;
using StockLine.Application.Products.DTOs;

namespace StockLine.Application.Common.Interfaces;

public interface IProductRepository
{
  Task<Product?> GetByReferenceAsync(Ean13 reference);
  Task<IEnumerable<Product>> GetAllAsync();
  Task AddAsync(Product product);
  Task UpdateAsync(Product product);
  Task DeleteAsync(Product product);
  Task<IEnumerable<JournalLogDto>> GetAllStockMovementsAsync(int page, string? movementType);
  Task SaveChangesAsync();

  Task<IEnumerable<Product>> GetByReferencesAsync(IEnumerable<Ean13> references);
  Task<List<Product>> GetFilteredProductsAsync(ProductSearchCriteria criteria);
}
