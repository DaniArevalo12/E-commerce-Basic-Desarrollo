/**
 * Espejo exacto de ProductResponse (backend/GrupoMerpes.Api/Dtos/Products/
 * ProductResponse.cs, Stage 4). El backend nunca serializa Stock ni
 * CreatedAtUtc en este DTO, asi que tampoco existen aqui.
 */
export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  isActive: boolean;
}
