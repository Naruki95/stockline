using StockLine.Application.Common.Interfaces;
using StockLine.Domain.Entities;
using StockLine.Domain.ValueObjects;
using StockLine.Domain.Enums;
using StockLine.Application.Products.DTOs;

namespace StockLine.Application.Products;

public class ProductApplicationService
{
  private readonly IProductRepository _repository;

  public ProductApplicationService(IProductRepository repository) => _repository = repository;

  // Create Product
  public async Task CreateProductAsync(CreateProductDto createProductDto)
  {
    // Create EAN13 Value Object, if not valid throw error
    var ean = Ean13.Create(createProductDto.Reference);

    // Searching existing with same EAN13, is exist throw error
    var existingProduct = await _repository.GetByReferenceAsync(ean);
    if (existingProduct != null) throw new InvalidOperationException("A product with this reference already exists.");

    Product newProduct;
    newProduct = createProductDto.IsFood ?
      new FoodProduct(ean, createProductDto.Name, createProductDto.PriceExclTax, createProductDto.ExpiryDate.GetValueOrDefault(), (ConsumptionType)createProductDto.FoodDestination.GetValueOrDefault())
        :
      new NonFoodProduct(ean, createProductDto.Name, createProductDto.PriceExclTax, (PackagingCondition)createProductDto.PackagingCondition.GetValueOrDefault());

    // Optionnal, add Quantity to the new product
    if (createProductDto.InitialQuantity > 0)
    {
      newProduct.RecordSupply(createProductDto.InitialQuantity);
    }

    // Save to the DB
    await _repository.AddAsync(newProduct);
  }

  // Create Supply/Inventory StockMovements
  public async Task RecordBulkStockMovementsAsync(IEnumerable<CreateStockMovementDto> stockMovementDtos, bool isSupply)
  {
    // List of Eans13
    var eans = stockMovementDtos.Select(s => Ean13.Create(s.Reference)).Distinct().ToList();

    // Request to DB to get unique products
    var products = (await _repository.GetByReferencesAsync(eans)).ToDictionary(p => p.Reference.Value);
    foreach (var item in stockMovementDtos)
    {
      // Check if any product has reference to add stockMovement
      if (!products.TryGetValue(item.Reference, out var product))
      {
        throw new KeyNotFoundException($"Product {item.Reference} not found.");
      }
      // Create Supply/Inventory StockMovement
      if(isSupply) product.RecordSupply(item.Quantity);
      else product.RecordInventory(item.Quantity);
    }
    // Save Database
    await _repository.SaveChangesAsync();
  }

  // Get All StockMovements of one Product
  public async Task<IEnumerable<JournalLogDto>> GetProductStockMovementsAsync(string ean)
  {
    // Check if Product exists with ean given, else throw error
    var product = await _repository.GetByReferenceAsync(Ean13.Create(ean)) ?? throw new KeyNotFoundException("Product not found.");
    var journalLogDtos = product.Movements.Select(movement =>
    {
      return new JournalLogDto(null, null, movement.Type.MovementToFrenchLabel(), Math.Abs(movement.Quantity), movement.EventDate);
    });

    return journalLogDtos.ToList();
  }

  // GetAll Products With filters
  public async Task<IEnumerable<ProductDto>> GetFilteredProductsAsync(ProductSearchCriteria criteria, int page)
  {
    // Getting in the DB depending of criteria
    var products = await _repository.GetFilteredProductsAsync(criteria);

    // if OutOfStockOnly true, applying GetCurrentStock to get the current product stock
    if (criteria.OutOfStockOnly == true)
    {
      products = products.Where(p => p.GetCurrentStock() <= 0).ToList();
    }

    // Pagination, max 20 elements sent to the web server
    var paginatedProducts = products
        .Skip((page - 1) * 20)
        .Take(20);

    // Mapping DTOS
    return paginatedProducts.Select(product =>
    {
      DateTime? expiryDate = null;
      string? foodDestination = null;
      string? condition = null;

      // if product is foodProduct, else NonFoodProduct
      if (product is FoodProduct food)
      {
        expiryDate = food.ExpiryDate;
        foodDestination = food.Destination.FoodDestinationToFrenchLabel();
      }
      else if (product is NonFoodProduct nonFood)
      {
        condition = nonFood.Condition.ConditionToFrenchLabel();
      }

      return new ProductDto(
          product.Reference.Value,
          product.Name,
          product.PriceExclTax,
          product.PriceInclTax,
          product.TaxRate,
          product.GetCurrentStock(),
          product.GetType().Name,
          expiryDate,
          foodDestination,
          condition
      );
    }).ToList();
  }

  // GetAll StockMovements
  public async Task<IEnumerable<JournalLogDto>> GetGlobalAuditLogAsync(int page, string? movementType) =>
      await _repository.GetAllStockMovementsAsync(page, movementType);

  // Delete product in cascade with a EAN given
  public async Task DeleteProductAsync(string reference)
  {
    var product = await _repository.GetByReferenceAsync(Ean13.Create(reference)) ?? throw new KeyNotFoundException("Product not found.");
    await _repository.DeleteAsync(product);
  }
}
