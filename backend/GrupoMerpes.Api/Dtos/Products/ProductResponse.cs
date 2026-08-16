namespace GrupoMerpes.Api.Dtos.Products;

/// <summary>
/// Nunca se serializa la entidad Product directamente. Solo lo necesario para el
/// catalogo (mismo patron que los DTOs de Auth en Stage 3): Stock y CreatedAtUtc
/// existen en la entidad pero no aportan nada a la pantalla de catalogo, asi que no
/// se exponen aqui.
/// </summary>
public class ProductResponse
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;

    /// <summary>Decimal de extremo a extremo -nunca double- igual que en Product.Price.</summary>
    public decimal Price { get; set; }

    public string ImageUrl { get; set; } = string.Empty;
    public bool IsActive { get; set; }
}
