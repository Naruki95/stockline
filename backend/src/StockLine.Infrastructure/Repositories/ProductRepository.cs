using Microsoft.EntityFrameworkCore;
using StockLine.Application.Common.Interfaces;
using StockLine.Application.Products.DTOs;
using StockLine.Domain.Entities;
using StockLine.Domain.ValueObjects;
using StockLine.Infrastructure.Persistence;
using StockLine.Domain.Enums;

namespace StockLine.Infrastructure.Repositories;

public class ProductRepository : IProductRepository
{
  private readonly StockLineDbContext _context;
  public ProductRepository(StockLineDbContext context) => _context = context;

  public async Task<Product?> GetByReferenceAsync(Ean13 reference) =>
      await _context.Products.Include(product => product.Movements).FirstOrDefaultAsync(product => product.Reference == reference);

  public async Task<IEnumerable<Product>> GetAllAsync() =>
      await _context.Products.Include(product => product.Movements).ToListAsync();

  public async Task AddAsync(Product product) { await _context.Products.AddAsync(product); await _context.SaveChangesAsync(); }
  public async Task UpdateAsync(Product product) { _context.Products.Update(product); await _context.SaveChangesAsync(); }
  public async Task DeleteAsync(Product product) { _context.Products.Remove(product); await _context.SaveChangesAsync(); }

  // Get All StockMovements with filters/page
  public async Task<IEnumerable<JournalLogDto>> GetAllStockMovementsAsync(int page, string? movementType)
  {
    // Getting all Products in a dictionnary with only ref/name parameters
    var productsDict = await _context.Products
        .AsNoTracking()
        .ToDictionaryAsync(
            product => product.Reference.Value,
            product => product.Name,
            StringComparer.OrdinalIgnoreCase
        );

    // Preparing StockMovements query
    var query = _context.Set<StockMovement>().AsNoTracking();

    // if movementType not null, apply the optionnal filter
    if (!string.IsNullOrWhiteSpace(movementType))
    {
      var typeTerm = movementType.Trim();
      if (Enum.TryParse<MovementType>(typeTerm, true, out var parsedType))
      {
        query = query.Where(movement => movement.Type == parsedType);
      }
    }

    // Applying the query with filters and pagination
    var recentMovementsWithRef = await query
        .OrderByDescending(movement => movement.EventDate)
        .Skip((page - 1) * 20)
        .Take(20)
        .Select(movement => new
        {
          Movement = movement,
          ProductEanObject = EF.Property<Ean13>(movement, "ProductReference")
        })
        .ToListAsync();

    // Dtos created here, joining products data with stockmovements
    var logs = recentMovementsWithRef.Select(stockMovement =>
    {
      var productRef = stockMovement.ProductEanObject?.Value ?? string.Empty;
      productsDict.TryGetValue(productRef, out var productName);

      return new JournalLogDto(
          productRef,
          productName ?? "Produit inconnu",
          stockMovement.Movement.Type.MovementToFrenchLabel(),
          stockMovement.Movement.Quantity,
          stockMovement.Movement.EventDate
      );
    });

    return logs.ToList();
  }

  public async Task SaveChangesAsync() => await _context.SaveChangesAsync();

  // Get products by Reference with all stockMovements in it

  public async Task<IEnumerable<Product>> GetByReferencesAsync(IEnumerable<Ean13> references)
  {
    // EAN References into a list
    var eanList = references.ToList();

    return await _context.Products
        .Include(product => product.Movements)
        .Where(product => eanList.Contains(product.Reference))
        .ToListAsync();
  }

  // GetAll products by Criteria with all stockMovements in it

  public async Task<List<Product>> GetFilteredProductsAsync(ProductSearchCriteria criteria)
  {
    // Preparing the query
    var query = _context.Products
        .Include(product => product.Movements)
        .AsNoTracking();

    // if SearchTerm exist
    if (!string.IsNullOrWhiteSpace(criteria.SearchTerm))
    {
        var term = criteria.SearchTerm.Trim();

        // If term can be created as Ean13, searchEan exist
        Ean13? searchEan = null;
        try
        {
          searchEan = Ean13.Create(term);
        }
        catch { }

        // Searching by name or EAN13
        query = query.Where(product => product.Name.ToLower().Contains(term.ToLower())
                              || (searchEan != null && product.Reference == searchEan));
    }

    if(criteria.OnlySellable)
    {
      DateTime today = DateTime.Now;
            query = query.Where(product =>
          // if product is FoodProduct, apply this condition query
          (product is FoodProduct && ((FoodProduct)product).ExpiryDate > today)
          ||
          // if product is NonFoodProduct, apply this condition query
          (product is NonFoodProduct && ((NonFoodProduct)product).Condition != PackagingCondition.Unsellable)
      );
    }

    if (!string.IsNullOrWhiteSpace(criteria.ProductType))
    {
      var typeTerm = criteria.ProductType.Trim();

      query = query.Where(product =>
          // if product is FoodProduct, apply this condition query
          (product is FoodProduct && ((FoodProduct)product).Destination.ToString() == typeTerm)
          ||
          // if product is NonFoodProduct, apply this condition query
          (product is NonFoodProduct && ((NonFoodProduct)product).Condition.ToString() == typeTerm)
      );
    }

    return await query.ToListAsync();
  }
}
