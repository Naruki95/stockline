namespace StockLine.Application.Products.DTOs;

public record ProductSearchCriteria(string? SearchTerm = null, string? ProductType = null, bool? OutOfStockOnly = null, bool OnlySellable = false);
