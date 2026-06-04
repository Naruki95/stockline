using Microsoft.AspNetCore.Mvc;
using StockLine.Application.Products;
using StockLine.Application.Products.DTOs;

namespace StockLine.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ProductsController : ControllerBase
{
  private readonly ProductApplicationService _service;
  public ProductsController(ProductApplicationService service) => _service = service;

  // Getall products with filters
  [HttpGet]
  public async Task<ActionResult<IEnumerable<ProductDto>>> GetProducts([FromQuery] ProductSearchCriteria criteria, [FromQuery] int page = 1) =>
      Ok(await _service.GetFilteredProductsAsync(criteria, page));

  // Create product
  [HttpPost]
  public async Task<IActionResult> CreateProduct([FromBody] CreateProductDto createProductDto)
  {
    try { await _service.CreateProductAsync(createProductDto); return StatusCode(201); }
    catch (Exception ex) { return BadRequest(new { message = ex.Message }); }
  }

  // Create product supply movements
  [HttpPost("supply")]
  public async Task<IActionResult> RecordBulkSupply([FromBody] IEnumerable<CreateStockMovementDto> requests)
  {
    try { await _service.RecordBulkStockMovementsAsync(requests, true); return Ok(); }
    catch (Exception ex) { return BadRequest(new { message = ex.Message }); }
  }

  // Create product inventory movements
  [HttpPost("inventory")]
  public async Task<IActionResult> RecordBulkInventory([FromBody] IEnumerable<CreateStockMovementDto> requests)
  {
    try { await _service.RecordBulkStockMovementsAsync(requests, false); return Ok(); }
    catch (Exception ex) { return BadRequest(new { message = ex.Message }); }
  }

  // Get unique product stockMovements
  [HttpGet("{reference}/movements")]
  public async Task<IActionResult> GetProductStockMovements(string reference)
  {
    try { return Ok(await _service.GetProductStockMovementsAsync(reference)); }
    catch (Exception) { return NotFound(); }
  }

  // Delete Product with all Stockmovements related
  [HttpDelete("{reference}")]
  public async Task<IActionResult> DeleteProduct(string reference)
  {
    try { await _service.DeleteProductAsync(reference); return NoContent(); }
    catch (Exception) { return NotFound(); }
  }

  // GetAll StockMovements
  [HttpGet("journal")]
  public async Task<ActionResult<IEnumerable<JournalLogDto>>> GetJournalLog([FromQuery] string? movementType = null, [FromQuery] int page = 1) =>
    Ok(await _service.GetGlobalAuditLogAsync(page, movementType));
}
