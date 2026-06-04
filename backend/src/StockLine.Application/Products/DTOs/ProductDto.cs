namespace StockLine.Application.Products.DTOs;

public record ProductDto(
    string Reference,
    string Name,
    decimal PriceExclTax,
    decimal PriceInclTax,
    decimal TaxRate,
    int CurrentStock,
    string ProductType,

    // Specific Food metadata
    DateTime? ExpiryDate,
    string? FoodDestination, // Will return "TakeAway", "DineIn", or "Both"

    // Specific Non-Food metadata
    string? Condition        // Will return "New", "Refurbished", or "Unsellable"
);
