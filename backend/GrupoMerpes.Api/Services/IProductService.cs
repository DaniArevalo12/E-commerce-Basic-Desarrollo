using GrupoMerpes.Api.Dtos.Products;

namespace GrupoMerpes.Api.Services;

public interface IProductService
{
    Task<List<ProductResponse>> GetActiveProductsAsync();
}
