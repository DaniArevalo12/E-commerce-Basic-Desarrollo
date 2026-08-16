using GrupoMerpes.Api.Data;
using GrupoMerpes.Api.Dtos.Products;
using Microsoft.EntityFrameworkCore;

namespace GrupoMerpes.Api.Services;

public class ProductService : IProductService
{
    private readonly AppDbContext _db;

    public ProductService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<List<ProductResponse>> GetActiveProductsAsync()
    {
        // AsNoTracking: consulta de solo lectura, sin costo de change tracking.
        // Where antes de Select: PostgreSQL filtra antes de proyectar, no se traen
        // columnas ni filas de mas.
        //
        // Orden: se pidio "IsActive DESC, CreatedAtUtc DESC", pero como esta consulta
        // ya filtra por IsActive == true, ordenar tambien por IsActive no cambiaria
        // nada (todas las filas valen true) - se simplifica a CreatedAtUtc DESC
        // (mas reciente primero), que es la parte de ese orden que si tiene efecto.
        return await _db.Products
            .AsNoTracking()
            .Where(p => p.IsActive)
            .OrderByDescending(p => p.CreatedAtUtc)
            .Select(p => new ProductResponse
            {
                Id = p.Id,
                Name = p.Name,
                Description = p.Description,
                Price = p.Price,
                ImageUrl = p.ImageUrl,
                IsActive = p.IsActive
            })
            .ToListAsync();
    }
}
