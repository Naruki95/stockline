using Microsoft.EntityFrameworkCore;
using StockLine.Application.Products;
using StockLine.Application.Common.Interfaces;
using StockLine.Infrastructure.Persistence;
using StockLine.Infrastructure.Repositories;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");

// On Docker, connectionString is declared in docker-compose.yml
builder.Services.AddDbContext<StockLineDbContext>(options =>
{
  if (!string.IsNullOrEmpty(connectionString))
  {
    // Docker environnement used
    options.UseSqlServer(connectionString);
  }
  else
  {
    // Developpement environnement (locally)
    options.UseSqlite("Data Source=stockline.db");
  }
});

// Scopes here
builder.Services.AddScoped<IProductRepository, ProductRepository>();
builder.Services.AddScoped<ProductApplicationService>();

// CORS only valable for developpement environnement
var allowedOrigins = builder.Configuration["AllowedOrigins"] ?? "http://localhost:5173";
builder.Services.AddCors(o => o.AddPolicy("AllowReact", p => p
    .WithOrigins(allowedOrigins.Split(','))
    .AllowAnyHeader()
    .AllowAnyMethod()));

var app = builder.Build();


// Seeding DbInitialize
using (var scope = app.Services.CreateScope())
{
  var services = scope.ServiceProvider;
  try
  {
    var context = services.GetRequiredService<StockLineDbContext>();
    DbInitializer.Seed(context);
  }
  catch (Exception ex)
  {
    var logger = services.GetRequiredService<ILogger<Program>>();
    logger.LogError(ex, "Une erreur est survenue lors du peuplement de la base de données.");
  }
}

using (var scope = app.Services.CreateScope())
{
  var context = scope.ServiceProvider.GetRequiredService<StockLineDbContext>();
  context.Database.EnsureCreated();
}

// Available only Developpement Environnement for making prompt directly
// http://localhost:5196/swagger/index.html
if (app.Environment.IsDevelopment()) { app.UseSwagger(); app.UseSwaggerUI(); }

app.UseCors("AllowReact");
app.UseAuthorization();
app.MapControllers();
app.Run();
