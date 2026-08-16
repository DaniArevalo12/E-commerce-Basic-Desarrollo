using GrupoMerpes.Api.Dtos.Products;
using GrupoMerpes.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace GrupoMerpes.Api.Controllers;

[ApiController]
[Route("api/products")]
public class ProductsController : ControllerBase
{
    private readonly IProductService _productService;

    public ProductsController(IProductService productService)
    {
        _productService = productService;
    }

    /// <summary>
    /// Publico, sin [Authorize]: el catalogo debe poder navegarse sin sesion (ver
    /// docs/architecture.md, decision sobre el guard de autenticacion solo en /cart).
    /// Un catalogo vacio es un resultado valido -> 200 con [], nunca 404.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(List<ProductResponse>), StatusCodes.Status200OK)]
    public async Task<ActionResult<List<ProductResponse>>> GetActiveProducts()
    {
        var products = await _productService.GetActiveProductsAsync();
        return Ok(products);
    }
}
