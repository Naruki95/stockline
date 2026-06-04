namespace StockLine.Application.Products.DTOs;
public record JournalLogDto(string? ReferenceEan, string? ProductName, string MovementType, int Quantity, DateTime EventDate);
